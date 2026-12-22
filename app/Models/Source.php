<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use OwenIt\Auditing\Contracts\Auditable;

/**
 * Something articles cite (4.2.3). `citation` is CSL-JSON: author [{family, given}], issued (a
 * year, kept as written, so "c. 1690" works), container-title, publisher, publisher-place,
 * volume, page, URL, DOI, ISBN.
 */
class Source extends Model implements Auditable
{
    use HasFactory, \OwenIt\Auditing\Auditable, SoftDeletes;

    public const TYPES = ['book', 'article-journal', 'manuscript', 'webpage', 'interview'];

    protected $fillable = ['type', 'title', 'citation', 'created_by', 'updated_by'];

    protected $casts = ['citation' => 'array'];

    protected static function booted(): void
    {
        static::saving(fn (self $source) => $source->label = $source->makeLabel());
    }

    /** Short form for the text: "Lambrick 1964", "Schimmel et al. 1986". */
    private function makeLabel(): string
    {
        $authors = array_values(array_filter(array_map(fn (array $author) => trim($author['family'] ?? $author['given'] ?? ''), $this->citation['author'] ?? [])));
        $name = match (true) {
            $authors === [] => mb_strimwidth((string) $this->title, 0, 60, '…'),
            count($authors) === 1 => $authors[0],
            count($authors) === 2 => "{$authors[0]} & {$authors[1]}",
            default => "{$authors[0]} et al.",
        };

        return mb_substr(trim($name.' '.($this->citation['issued'] ?? '')), 0, 120);
    }

    /**
     * The bibliography entry, in author-date order: Author. Year. Title. Container, volume, pages.
     * Place: Publisher.
     *
     * @return array{text: string, url: string|null}
     */
    public function reference(): array
    {
        $field = fn (string $key) => trim((string) ($this->citation[$key] ?? ''));
        $authors = implode('; ', array_filter(array_map(
            fn (array $author) => implode(', ', array_filter([trim($author['family'] ?? ''), trim($author['given'] ?? '')])),
            $this->citation['author'] ?? []
        )));
        $container = implode(', ', array_filter([$field('container-title'), $field('volume'), $field('page')]));
        $publisher = implode(': ', array_filter([$field('publisher-place'), $field('publisher')]));

        $parts = array_filter([$authors, $field('issued'), $this->title, $container, $publisher, $field('ISBN') ? 'ISBN '.$field('ISBN') : '']);
        $doi = preg_replace('~^(https?://(dx\.)?doi\.org/|doi:)~i', '', $field('DOI'));

        $text = implode(' ', array_map(fn (string $part) => preg_match('/[.?!۔؟]$/u', $part) ? $part : "{$part}.", $parts));

        return [
            // Sindhi, Urdu and Arabic references take their own comma and semicolon.
            'text' => preg_match('/\p{Arabic}/u', (string) $this->title) ? strtr($text, [', ' => '، ', '; ' => '؛ ']) : $text,
            'url' => $doi ? "https://doi.org/{$doi}" : ($field('URL') ?: null),
        ];
    }
}
