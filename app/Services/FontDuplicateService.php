<?php

namespace App\Services;

use App\Enums\FontFormat;
use App\Models\Font;
use App\Models\Language;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Throwable;

/**
 * Finds duplicate fonts in the font library and on disk.
 *
 * - Identical: byte-for-byte equal files, whether registered several times or copied under
 *   other names. One is reported as the original, the rest as copies that are safe to delete.
 * - Other versions: different files carrying the same font name inside them (e.g. v1.0 and v2.1).
 *   The newest is recommended; the rest are listed for review.
 *
 * The original is the file whose name matches the name embedded in the font, then the one
 * registered first, then the oldest file. Deleting a copy moves any language that uses it
 * onto the font that is kept.
 */
class FontDuplicateService
{
    private const LANGUAGE_FONT_COLUMNS = ['body_font_id' => 'body', 'heading_font_id' => 'headings', 'ui_font_id' => 'ui'];

    /** @var array<int, list<array{language: string, role: string}>> font id => language roles using it */
    private array $usage = [];

    public function report(): array
    {
        $files = $this->scanFiles();
        $fonts = Font::whereIn('type', ['local', 'uploaded'])->orderBy('id')->get();
        $this->usage = $this->languageUsage();

        // Attach every font record to the file it points at.
        foreach ($fonts as $font) {
            $path = $font->sourceFilePath();
            $real = $path ? realpath($path) : false;
            if ($real && isset($files[$real])) {
                $files[$real]['fonts'][] = $font;
            }
        }

        $clusters = collect($files)->groupBy('hash')->map(fn (Collection $group) => $this->describeCluster($group->values()));

        $identical = $clusters
            ->filter(fn ($cluster) => count($cluster['copies']) > 0)
            ->map(fn ($cluster) => $cluster + ['match' => 'identical'])
            ->values();

        $versions = $clusters
            ->filter(fn ($cluster) => $cluster['family_key'] !== '')
            ->groupBy('family_key')
            ->filter(fn (Collection $group) => $group->count() > 1)
            ->map(fn (Collection $group) => $this->describeVersionGroup($group))
            ->values();

        $removable = $identical->flatMap(fn ($group) => $group['copies']);

        return [
            'identical' => $identical->all(),
            'versions' => $versions->all(),
            'summary' => [
                'fonts' => $fonts->count(),
                'files' => count($files),
                'identical_groups' => $identical->count(),
                'version_groups' => $versions->count(),
                'removable_fonts' => $removable->where('kind', 'font')->count(),
                'removable_files' => $removable->filter(fn ($item) => $item['deletes_file'])->count(),
                'reclaimable_bytes' => $removable->filter(fn ($item) => $item['deletes_file'])->sum('size'),
            ],
        ];
    }

    /**
     * Delete the given copies (ids as reported: "font:12", "file:public/fonts/x.ttf",
     * "version:<hash>"). Ids not offered as deletable by a fresh report are ignored.
     *
     * @return array{fonts: int, files: int, reassigned: int}
     */
    public function delete(array $ids): array
    {
        $report = $this->report();
        $allowed = [];
        foreach ($report['identical'] as $group) {
            foreach ($group['copies'] as $copy) {
                $allowed[$copy['id']] = $copy;
            }
        }
        foreach ($report['versions'] as $group) {
            foreach ($group['items'] as $item) {
                if (! $item['recommended']) {
                    $allowed[$item['id']] = $item;
                }
            }
        }

        $fontIds = [];
        $paths = [];
        $replacements = [];
        foreach (array_unique($ids) as $id) {
            $item = $allowed[$id] ?? null;
            if (! $item) {
                continue;
            }
            foreach ($item['font_ids'] as $fontId) {
                $fontIds[] = $fontId;
                $replacements[$fontId] = $item['replacement_font_id'];
            }
            array_push($paths, ...$item['delete_paths']);
        }

        $result = ['fonts' => 0, 'files' => 0, 'reassigned' => 0];

        DB::transaction(function () use ($fontIds, $replacements, &$result) {
            foreach (Font::whereIn('id', $fontIds)->get() as $font) {
                $replacement = $replacements[$font->id];
                if ($replacement && in_array($replacement, $fontIds, true)) {
                    $replacement = null;
                }
                foreach (array_keys(self::LANGUAGE_FONT_COLUMNS) as $column) {
                    $result['reassigned'] += Language::withoutGlobalScopes()->where($column, $font->id)->update([$column => $replacement]);
                }
                $this->deleteConvertedFiles($font);
                $font->delete();
                $result['fonts']++;
            }
        });

        // Files are removed only after the records are gone, and only inside the font folders.
        foreach (array_unique($paths) as $relative) {
            $absolute = realpath(base_path($relative));
            if ($absolute && $this->isInsideFontFolder($absolute) && ! $this->isReferenced($absolute) && File::delete($absolute)) {
                $result['files']++;
            }
        }

        app(FontService::class)->clearFontCache();

        return $result;
    }

    /**
     * One set of byte-identical files: pick the original file and font record, list the rest as copies.
     */
    private function describeCluster(Collection $files): array
    {
        $ranked = $files->sortBy(fn ($file) => [
            -$this->nameMatch($file),
            empty($file['fonts']) ? 1 : 0,
            empty($file['fonts']) ? PHP_INT_MAX : min(array_map(fn ($font) => $font->id, $file['fonts'])),
            $file['mtime'],
            strlen($file['name']),
        ])->values();

        $originalFile = $ranked->first();
        // Languages follow the kept record on delete, so usage does not decide the original;
        // an active record is preferred so those languages keep a working font.
        $originalFonts = collect($originalFile['fonts'])->sortBy(fn (Font $font) => [
            $font->is_active ? 0 : 1,
            $font->id,
        ])->values();
        $originalFont = $originalFonts->first();

        $copies = [];
        foreach ($originalFonts->slice(1) as $font) {
            $copies[] = $this->fontItem($font, $originalFile, false, $originalFont, ['code' => 'registered_again']);
        }
        foreach ($ranked->slice(1) as $file) {
            if (empty($file['fonts'])) {
                $copies[] = $this->fileItem($file, $originalFile);

                continue;
            }
            foreach ($file['fonts'] as $index => $font) {
                // The file goes with its last record.
                $copies[] = $this->fontItem($font, $file, $index === count($file['fonts']) - 1, $originalFont, ['code' => 'copied_file']);
            }
        }

        return [
            'key' => $originalFile['hash'],
            'internal_name' => $originalFile['internal_name'],
            'version' => $originalFile['version'],
            'family_key' => $this->familyKey($originalFile['internal_name']),
            'size' => $originalFile['size'],
            'original' => $originalFont
                ? $this->fontItem($originalFont, $originalFile, false, null, null)
                : $this->fileItem($originalFile, null),
            'reason' => $this->originalReason($originalFile, $ranked, $originalFont),
            'copies' => $copies,
            'files' => $files->map(fn ($file) => $file['relative'])->all(),
            'font_ids' => $files->flatMap(fn ($file) => array_map(fn ($font) => $font->id, $file['fonts']))->all(),
            'original_font_id' => $originalFont?->id,
        ];
    }

    /**
     * Clusters that hold the same named font in different versions; the newest is recommended.
     */
    private function describeVersionGroup(Collection $clusters): array
    {
        $ranked = $clusters->sortBy(fn ($cluster) => [
            -$this->versionNumber($cluster['version']),
            $cluster['original_font_id'] && ! empty($this->usage[$cluster['original_font_id']]) ? 0 : 1,
            $cluster['original_font_id'] ? 0 : 1,
            -$cluster['size'],
        ])->values();
        $keep = $ranked->first();

        return [
            'key' => $keep['family_key'],
            'match' => 'version',
            'internal_name' => $keep['internal_name'],
            'items' => $ranked->map(fn ($cluster, $index) => [
                'id' => 'version:'.$cluster['key'],
                'kind' => 'version',
                'recommended' => $index === 0,
                'internal_name' => $cluster['internal_name'],
                'version' => $cluster['version'],
                'size' => $cluster['size'],
                'original' => $cluster['original'],
                'files' => $cluster['files'],
                'used_by' => collect($cluster['font_ids'])->flatMap(fn ($id) => $this->usage[$id] ?? [])->unique(fn ($use) => $use['language'].'|'.$use['role'])->values()->all(),
                'font_ids' => $cluster['font_ids'],
                'delete_paths' => $cluster['files'],
                'deletes_file' => true,
                'replacement_font_id' => $keep['original_font_id'],
            ])->all(),
        ];
    }

    /** @param  array{code: string, name?: string}|null  $note  translated on the page */
    private function fontItem(Font $font, array $file, bool $deletesFile, ?Font $replacement, ?array $note): array
    {
        return [
            'id' => 'font:'.$font->id,
            'kind' => 'font',
            'font_id' => $font->id,
            'name' => $font->display_name ?: $font->name,
            'family_name' => $font->family_name,
            'preview_text' => $font->is_rtl ? ($font->sample_text_rtl ?: $font->preview_text) : $font->preview_text,
            'type' => $font->type,
            'path' => $file['relative'],
            'url' => $file['url'],
            'size' => $file['size'],
            'created_at' => $font->created_at?->toIso8601String(),
            'is_active' => (bool) $font->is_active,
            'converted' => ! empty($font->converted_files),
            'used_by' => $this->usage[$font->id] ?? [],
            'note' => $note,
            'deletes_file' => $deletesFile,
            'font_ids' => [$font->id],
            'delete_paths' => $deletesFile ? [$file['relative']] : [],
            'replacement_font_id' => $replacement?->id,
        ];
    }

    private function fileItem(array $file, ?array $original): array
    {
        return [
            'id' => 'file:'.$file['relative'],
            'kind' => 'file',
            'font_id' => null,
            'name' => $file['name'],
            'family_name' => null,
            'preview_text' => null,
            'type' => null,
            'path' => $file['relative'],
            'url' => $file['url'],
            'size' => $file['size'],
            'created_at' => date(DATE_ATOM, $file['mtime']),
            'is_active' => false,
            'converted' => false,
            'used_by' => [],
            'note' => $original ? ['code' => 'unregistered_copy', 'name' => $original['name']] : null,
            'deletes_file' => true,
            'font_ids' => [],
            'delete_paths' => [$file['relative']],
            'replacement_font_id' => null,
        ];
    }

    /**
     * Why the original was chosen, as a code (plus values) that the page translates.
     */
    private function originalReason(array $file, Collection $ranked, ?Font $font): array
    {
        if ($ranked->count() > 1 && $this->nameMatch($file) > $this->nameMatch($ranked[1])) {
            return ['code' => 'name_match', 'name' => $file['internal_name']];
        }
        if ($font) {
            $firstId = $ranked->flatMap(fn ($candidate) => array_map(fn ($record) => $record->id, $candidate['fonts']))->min();

            return $firstId === $font->id
                ? ['code' => 'registered_first', 'id' => $font->id]
                : ['code' => 'earliest_active', 'id' => $firstId];
        }

        return ['code' => 'oldest_file'];
    }

    /**
     * All font files in public/fonts and storage/app/public/fonts (except converted output), keyed by real path.
     */
    private function scanFiles(): array
    {
        $extensions = FontFormat::allFormats();
        $files = [];

        foreach ($this->fontFolders() as $folder) {
            if (! File::isDirectory($folder)) {
                continue;
            }
            foreach (File::allFiles($folder) as $file) {
                $real = $file->getRealPath();
                if (! $real || isset($files[$real]) || ! in_array(strtolower($file->getExtension()), $extensions, true)
                    || str_contains($real, DIRECTORY_SEPARATOR.'converted'.DIRECTORY_SEPARATOR)) {
                    continue;
                }

                [$internalName, $version] = $this->readNames($real);
                $relative = ltrim(str_replace(base_path(), '', $real), DIRECTORY_SEPARATOR);
                $files[$real] = [
                    'real' => $real,
                    'relative' => $relative,
                    'url' => $this->publicUrl($relative),
                    'name' => $file->getFilename(),
                    'hash' => sha1_file($real),
                    'size' => $file->getSize(),
                    'mtime' => $file->getMTime(),
                    'internal_name' => $internalName,
                    'version' => $version,
                    'fonts' => [],
                ];
            }
        }

        return $files;
    }

    private function publicUrl(string $relative): ?string
    {
        foreach (['public/' => '', 'storage/app/public/' => 'storage/'] as $prefix => $urlPrefix) {
            if (str_starts_with($relative, $prefix)) {
                return asset($urlPrefix.implode('/', array_map('rawurlencode', explode('/', substr($relative, strlen($prefix))))));
            }
        }

        return null;
    }

    private function fontFolders(): array
    {
        return [public_path('fonts'), storage_path('app/public/fonts')];
    }

    private function isInsideFontFolder(string $absolute): bool
    {
        foreach ($this->fontFolders() as $folder) {
            $root = realpath($folder);
            if ($root && str_starts_with($absolute, $root.DIRECTORY_SEPARATOR)) {
                return true;
            }
        }

        return false;
    }

    private function isReferenced(string $absolute): bool
    {
        return Font::whereIn('type', ['local', 'uploaded'])->get()
            ->contains(fn (Font $font) => ($path = $font->sourceFilePath()) && realpath($path) === $absolute);
    }

    /**
     * Remove a deleted font's converted web fonts unless another font still lists them.
     */
    private function deleteConvertedFiles(Font $font): void
    {
        $paths = collect($font->converted_files ?? [])->pluck('path')->filter();
        if ($paths->isEmpty()) {
            return;
        }

        $stillUsed = Font::where('id', '!=', $font->id)->whereNotNull('converted_files')->get()
            ->flatMap(fn (Font $other) => collect($other->converted_files)->pluck('path'))
            ->all();

        foreach ($paths->diff($stillUsed) as $path) {
            $real = realpath($path);
            if ($real && str_starts_with($real, realpath(storage_path('app/public/fonts')).DIRECTORY_SEPARATOR)) {
                File::delete($real);
            }
        }
    }

    /** @return array<int, list<string>> */
    private function languageUsage(): array
    {
        $usage = [];
        foreach (Language::withoutGlobalScopes()->get(['id', 'name', ...array_keys(self::LANGUAGE_FONT_COLUMNS)]) as $language) {
            foreach (self::LANGUAGE_FONT_COLUMNS as $column => $role) {
                if ($language->{$column}) {
                    $usage[$language->{$column}][] = ['language' => $language->name, 'role' => $role];
                }
            }
        }

        return $usage;
    }

    /** @return array{0: ?string, 1: ?string} full name and version string embedded in the font */
    private function readNames(string $path): array
    {
        try {
            $font = \FontLib\Font::load($path);
            if (! $font) {
                return [null, null];
            }
            $font->parse();
            $names = [trim((string) $font->getFontFullName()) ?: null, trim((string) $font->getFontVersion()) ?: null];
            $font->close();

            return $names;
        } catch (Throwable) {
            return [null, null];
        }
    }

    /**
     * 2 when the file name equals the embedded font name, 1 when one contains the other.
     */
    private function nameMatch(array $file): int
    {
        $name = $this->normalize(pathinfo($file['name'], PATHINFO_FILENAME));
        $internal = $this->normalize((string) $file['internal_name']);
        if ($name === '' || $internal === '') {
            return 0;
        }
        if ($name === $internal) {
            return 2;
        }

        return str_contains($name, $internal) || str_contains($internal, $name) ? 1 : 0;
    }

    /** Embedded name without version numbers or "Regular", so v1.0 and v2.1 of a font compare equal. */
    private function familyKey(?string $internalName): string
    {
        $name = preg_replace('/\b(v(ersion)?\s*)?\d+(\.\d+)*\b|\bregular\b/i', ' ', (string) $internalName);

        return $this->normalize($name);
    }

    private function normalize(string $value): string
    {
        return preg_replace('/[^a-z0-9]+/', '', strtolower(str_replace('regular', '', strtolower($value))));
    }

    private function versionNumber(?string $version): float
    {
        return preg_match('/\d+(\.\d+)?/', (string) $version, $match) ? (float) $match[0] : 0.0;
    }
}
