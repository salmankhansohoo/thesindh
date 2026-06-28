<?php

namespace App\Services;

use App\Models\ContentType;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class ContentManagerNeighborResolver
{
    public function __construct(
        protected UserContentVisibilityService $userContentVisibility,
    ) {}

    /**
     * @return array{previous: ?array{slug: string, title: string, url: string, featured_image: ?string}, next: ?array{slug: string, title: string, url: string, featured_image: ?string}}
     */
    public function resolve(ContentType $contentType, object $entry): array
    {
        if ($contentType->kind !== 'collection' || ! Schema::hasTable($contentType->table_name)) {
            return ['previous' => null, 'next' => null];
        }

        $table = $contentType->table_name;

        $publishedAt = $entry->published_at ?? null;
        $createdAt = $entry->created_at ?? null;
        $ts = $publishedAt ?? $createdAt;
        if ($ts === null) {
            return ['previous' => null, 'next' => null];
        }

        $id = (int) $entry->id;

        $neighborSelect = $this->neighborSelectColumns($table);

        $publishedBase = function () use ($table) {
            $q = DB::table($table)->where('status', 'published');
            if (Schema::hasColumn($table, 'deleted_at')) {
                $q->whereNull('deleted_at');
            }

            $this->userContentVisibility->applyPublicAuthorFilter($q, $table);

            return $q;
        };

        /** @var object|null $previous */
        $previous = $publishedBase()
            ->where(function ($q) use ($ts, $id) {
                $q->whereRaw('COALESCE(published_at, created_at) < ?', [$ts])
                    ->orWhere(function ($q2) use ($ts, $id) {
                        $q2->whereRaw('COALESCE(published_at, created_at) = ?', [$ts])
                            ->where('id', '<', $id);
                    });
            })
            ->orderByRaw('COALESCE(published_at, created_at) DESC')
            ->orderByDesc('id')
            ->first($neighborSelect);

        /** @var object|null $next */
        $next = $publishedBase()
            ->where(function ($q) use ($ts, $id) {
                $q->whereRaw('COALESCE(published_at, created_at) > ?', [$ts])
                    ->orWhere(function ($q2) use ($ts, $id) {
                        $q2->whereRaw('COALESCE(published_at, created_at) = ?', [$ts])
                            ->where('id', '>', $id);
                    });
            })
            ->orderByRaw('COALESCE(published_at, created_at) ASC')
            ->orderBy('id')
            ->first($neighborSelect);

        $segment = trim($contentType->getFrontendSlug(), '/');

        $map = function (?object $row) use ($segment, $table): ?array {
            if (! $row) {
                return null;
            }
            $slug = $row->slug ? (string) $row->slug : (string) $row->id;
            $title = isset($row->title) && is_string($row->title) && $row->title !== ''
                ? $row->title
                : $slug;

            return [
                'slug' => $slug,
                'title' => $title,
                'url' => '/'.$segment.'/'.$slug,
                'featured_image' => $this->resolveNeighborFeaturedImage($table, $row),
            ];
        };

        return [
            'previous' => $map($previous),
            'next' => $map($next),
        ];
    }

    /**
     * @return list<string>
     */
    private function neighborSelectColumns(string $table): array
    {
        $columns = ['id', 'slug', 'title'];
        if (Schema::hasColumn($table, 'data')) {
            $columns[] = 'data';
        }
        foreach (['featured_image', 'featuredimage'] as $c) {
            if (Schema::hasColumn($table, $c)) {
                $columns[] = $c;
            }
        }

        return $columns;
    }

    private function resolveNeighborFeaturedImage(string $table, object $row): ?string
    {
        foreach (['featured_image', 'featuredimage'] as $col) {
            if (! Schema::hasColumn($table, $col)) {
                continue;
            }
            $v = $row->{$col} ?? null;
            if (is_string($v) && trim($v) !== '') {
                return $this->normalizeNeighborImageUrl($v);
            }
        }

        $rawData = $row->data ?? null;
        if ($rawData === null || $rawData === '') {
            return null;
        }
        $data = is_string($rawData) ? json_decode($rawData, true) : $rawData;
        if (! is_array($data)) {
            return null;
        }
        foreach (['featured_image', 'featuredimage', 'image'] as $k) {
            if (! empty($data[$k]) && is_string($data[$k]) && trim($data[$k]) !== '') {
                return $this->normalizeNeighborImageUrl($data[$k]);
            }
        }

        return null;
    }

    private function normalizeNeighborImageUrl(string $url): ?string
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
