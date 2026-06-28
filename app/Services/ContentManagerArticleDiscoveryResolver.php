<?php

namespace App\Services;

use App\Models\ContentType;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class ContentManagerArticleDiscoveryResolver
{
    public function __construct(
        protected UserContentVisibilityService $userContentVisibility,
    ) {}

    /**
     * @return array{recent: list<array<string, mixed>>, popular: list<array<string, mixed>>, featured: list<array<string, mixed>>}
     */
    public function resolve(ContentType $contentType, object $entry): array
    {
        if ($contentType->kind !== 'collection' || ! Schema::hasTable($contentType->table_name)) {
            return ['recent' => [], 'popular' => [], 'featured' => []];
        }

        $table = $contentType->table_name;
        $id = (int) $entry->id;
        $segment = trim($contentType->getFrontendSlug(), '/');

        $publishedBase = DB::table($table)
            ->where('status', 'published')
            ->where('id', '!=', $id);

        if (Schema::hasColumn($table, 'deleted_at')) {
            $publishedBase->whereNull('deleted_at');
        }

        $this->userContentVisibility->applyPublicAuthorFilter($publishedBase, $table);

        $recent = (clone $publishedBase)
            ->orderByRaw('COALESCE(published_at, created_at) DESC')
            ->orderByDesc('id')
            ->limit(6)
            ->get();

        $popular = (clone $publishedBase);
        if (Schema::hasColumn($table, 'view_count')) {
            $popular->orderByDesc('view_count')->orderByRaw('COALESCE(published_at, created_at) DESC')->orderByDesc('id');
        } else {
            $popular->orderByDesc('updated_at')->orderByDesc('id');
        }
        $popular = $popular->limit(6)->get();

        $featured = collect();
        if (Schema::hasColumn($table, 'is_featured')) {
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

        $excerptRaw = $data['excerpt'] ?? $data['summary'] ?? $data['description'] ?? '';
        $excerpt = is_string($excerptRaw) ? strip_tags($excerptRaw) : '';
        $excerpt = Str::squish($excerpt);
        if (Str::length($excerpt) > 160) {
            $excerpt = Str::limit($excerpt, 157, '…');
        }

        $img = $data['featured_image'] ?? $data['featuredimage'] ?? $data['image'] ?? null;
        $img = is_string($img) ? $this->normalizeImageUrl($img) : null;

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
