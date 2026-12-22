<?php

namespace App\Services;

use App\Models\Media;
use App\Services\Content\RichText;
use App\Models\ContentType;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ContentManagerArticleDiscoveryResolver
{
    public function __construct(
        protected PublicEntryVisibility $publicEntries,
    ) {}

    /**
     * @return array{recent: list<array<string, mixed>>, popular: list<array<string, mixed>>, featured: list<array<string, mixed>>}
     */
    public function resolve(ContentType $contentType, object $entry): array
    {
        if ($contentType->kind !== 'collection' || ! TableSchema::hasTable($contentType->table_name)) {
            return ['recent' => [], 'popular' => [], 'featured' => []];
        }

        $table = $contentType->table_name;
        $id = (int) $entry->id;
        $segment = trim($contentType->getFrontendSlug(), '/');

        $publishedBase = $this->publicEntries->apply(app(\App\Services\Entries\EntryTable::class)->query($table), $table)
            ->where('id', '!=', $id);

        $recent = (clone $publishedBase)
            ->orderByRaw('COALESCE(published_at, created_at) DESC')
            ->orderByDesc('id')
            ->limit(6)
            ->get();

        $popular = (clone $publishedBase);
        if (TableSchema::hasColumn($table, 'view_count')) {
            $popular->orderByDesc('view_count')->orderByRaw('COALESCE(published_at, created_at) DESC')->orderByDesc('id');
        } else {
            $popular->orderByDesc('updated_at')->orderByDesc('id');
        }
        $popular = $popular->limit(6)->get();

        $featured = collect();
        if (TableSchema::hasColumn($table, 'is_featured')) {
            $featured = (clone $publishedBase)
                ->where('is_featured', true)
                ->orderByRaw('COALESCE(published_at, created_at) DESC')
                ->orderByDesc('id')
                ->limit(6)
                ->get();
        }

        $map = fn (Collection $rows): array => $rows
            ->map(fn (object $row): array => $this->mapCard($segment, $row))
            ->values()
            ->all();

        return [
            'recent' => $map($recent),
            'popular' => $map($popular),
            'featured' => $map($featured),
        ];
    }

    /**
     * @return array{slug: string, title: string, url: string, excerpt: string, featured_image: ?string}
     */
    private function mapCard(string $segment, object $row): array
    {
        $slug = $row->slug ? (string) $row->slug : (string) $row->id;
        $title = isset($row->title) && is_string($row->title) && $row->title !== ''
            ? $row->title
            : $slug;

        $data = [];
        if (! empty($row->data)) {
            $decoded = is_string($row->data) ? json_decode($row->data, true) : $row->data;
            $data = is_array($decoded) ? $decoded : [];
        }

        $excerptRaw = $row->excerpt ?? $row->description ?? $data['excerpt'] ?? $data['summary'] ?? $data['description'] ?? '';
        $excerpt = is_string($excerptRaw) ? RichText::plainText($excerptRaw) : '';
        if (Str::length($excerpt) > 160) {
            $excerpt = Str::limit($excerpt, 157, '…');
        }

        $img = $row->featured_image ?? $data['featured_image'] ?? $data['featuredimage'] ?? $data['image'] ?? null;
        $img = is_string($img) ? Media::publicImage($this->normalizeImageUrl($img)) : null;

        return [
            'slug' => $slug,
            'title' => $title,
            'url' => '/'.$segment.'/'.$slug,
            'excerpt' => $excerpt,
            'featured_image' => $img,
        ];
    }

    private function normalizeImageUrl(string $url): ?string
    {
        $url = trim($url);
        if ($url === '') {
            return null;
        }
        if (preg_match('#^https?://#i', $url) || str_starts_with($url, '/')) {
            return $url;
        }
        if (str_starts_with($url, 'storage/')) {
            return '/'.ltrim($url, '/');
        }

        return $url;
    }
}
