<?php

namespace App\Services;

use App\Models\ContentType;
use App\Models\Media;
use App\Models\GlobalSetting;
use Illuminate\Support\Str;

class SeoService
{
    public function __construct(
        protected UrlStructureService $urlStructureService,
    ) {}

    public function siteName(): string
    {
        return (string) GlobalSetting::getSetting('site_name', config('app.name', 'The Sindh'));
    }

    public function siteDescription(): string
    {
        return (string) GlobalSetting::getSetting(
            'site_description',
            'Discover Sindh — Indus Valley Civilization, Sindhi culture, history, geography, and heritage of Pakistan\'s southeastern province.'
        );
    }

    public function logoUrl(): string
    {
        $logo = GlobalSetting::getSetting('site_logo', '');

        return $logo ? (str_starts_with($logo, 'http') ? $logo : url($logo)) : url('/images/logo.png');
    }

    /** @return list<string> */
    public function socialUrls(): array
    {
        return array_values(array_filter([
            GlobalSetting::getSetting('facebook_url'),
            GlobalSetting::getSetting('twitter_url'),
            GlobalSetting::getSetting('instagram_url'),
            GlobalSetting::getSetting('linkedin_url'),
            GlobalSetting::getSetting('youtube_url'),
        ]));
    }

    /**
     * Build a complete SEO payload for Inertia / PublicLayout.
     *
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    public function page(array $overrides = []): array
    {
        $defaults = [
            'title' => GlobalSetting::getSetting('default_meta_title', $this->siteName()),
            'description' => GlobalSetting::getSetting('default_meta_description', $this->siteDescription()),
            'keywords' => GlobalSetting::getSetting(
                'default_meta_keywords',
                'Sindh, Sindhi culture, Sindhi history, Indus Valley Civilization, Mohenjo-daro, Pakistan, Karachi, Hyderabad Sindh, Thar Desert, Ajrak, Sindhi heritage'
            ),
            'image' => $this->logoUrl(),
            'type' => 'website',
            'url' => url()->current(),
        ];

        return array_merge($defaults, $overrides);
    }

    /**
     * SEO for a CMS / collection entry (uses seo_settings + fallbacks).
     *
     * @param  object|array<string, mixed>  $entry
     * @param  list<array{name: string, url: string}>  $breadcrumbs
     * @return array<string, mixed>
     */
    public function forEntry(ContentType $contentType, object|array $entry, array $breadcrumbs = []): array
    {
        $row = is_array($entry) ? $entry : json_decode(json_encode($entry), true);
        $row = is_array($row) ? $row : [];

        $data = $this->decodeJsonField($row['data'] ?? []);
        $seoSettings = $this->decodeJsonField($row['seo_settings'] ?? []);

        $title = $this->firstNonEmpty([
            $seoSettings['meta_title'] ?? null,
            $row['meta_title'] ?? null,
            $data['meta_title'] ?? null,
            $row['title'] ?? null,
            $data['title'] ?? null,
            $row['name'] ?? null,
            $data['name'] ?? null,
            $data['heading'] ?? null,
        ], 'Untitled');

        $description = $this->firstNonEmpty([
            $seoSettings['meta_description'] ?? null,
            $row['meta_description'] ?? null,
            $data['meta_description'] ?? null,
            $row['excerpt'] ?? null,
            $data['excerpt'] ?? null,
            $row['description'] ?? null,
            $data['description'] ?? null,
            $data['summary'] ?? null,
        ], $this->siteDescription());

        $description = Str::limit(strip_tags((string) $description), 160, '');

        $keywords = $this->firstNonEmpty([
            $seoSettings['meta_keywords'] ?? null,
            $row['meta_keywords'] ?? null,
            $data['meta_keywords'] ?? null,
        ], $this->sectionKeywords($contentType->api_id));

        $image = $this->firstNonEmpty([
            $row['featured_image'] ?? null,
            $data['featured_image'] ?? null,
            $data['image'] ?? null,
        ], $this->logoUrl());

        $image = Media::publicImage($image);
        if ($image && ! str_starts_with((string) $image, 'http')) {
            $image = url(ltrim((string) $image, '/'));
        }

        $pageUrl = $this->publicEntryUrl($contentType, (object) $row);
        $publishedAt = $row['published_at'] ?? $row['created_at'] ?? null;
        $modifiedAt = $row['updated_at'] ?? $publishedAt;

        $schemas = [
            $this->generateWebPageSchema($title, $description, $pageUrl, $publishedAt, $modifiedAt),
        ];

        if ($breadcrumbs !== []) {
            $schemas[] = $this->generateBreadcrumbSchema($breadcrumbs);
        }

        $schemas[] = $this->generateArticleSchema([
            'title' => $title,
            'description' => $description,
            'url' => $pageUrl,
            'image' => $image,
            'published_at' => $publishedAt,
            'updated_at' => $modifiedAt,
            'section' => $this->sectionLabel($contentType->api_id),
        ]);

        return $this->page([
            'title' => "{$title} | {$this->siteName()}",
            'description' => $description,
            'keywords' => $keywords,
            'image' => $image,
            'type' => 'article',
            'url' => $pageUrl,
            'published_at' => $publishedAt,
            'modified_at' => $modifiedAt,
            'breadcrumbs' => $breadcrumbs,
            'schemas' => $schemas,
            'schema' => $this->encodeSchemas($schemas),
        ]);
    }

    public function publicEntryUrl(ContentType $contentType, object $entry): string
    {
        $slug = $entry->slug ?? $entry->id ?? '';

        return match ($contentType->api_id) {
            'history' => url("/history/{$slug}"),
            'culture' => url("/culture/{$slug}"),
            'geography' => url("/geography/{$slug}"),
            'post', 'posts', 'blog', 'blogs' => url(ltrim($this->urlStructureService->generatePostUrl($entry), '/')),
            'page', 'pages' => url(ltrim($this->urlStructureService->generatePageUrl($entry), '/')),
            default => url(trim($contentType->getFrontendSlug(), '/')."/{$slug}"),
        };
    }

    /**
     * @param  array<string, mixed>  $article
     */
    public function generateNewsArticleSchema(array $article): string
    {
        $schema = [
            '@context' => 'https://schema.org',
            '@type' => 'NewsArticle',
            'headline' => $article['title'] ?? '',
            'datePublished' => $article['published_at'] ?? '',
            'dateModified' => $article['updated_at'] ?? $article['published_at'] ?? '',
            'author' => [
                '@type' => 'Person',
                'name' => $article['author']['name'] ?? 'The Sindh Reporter',
                'url' => isset($article['author']['slug']) ? url("/author/{$article['author']['slug']}") : url('/'),
            ],
            'publisher' => $this->publisherSchema(),
            'image' => [
                '@type' => 'ImageObject',
                'url' => $article['image'] ?? $article['featured_image'] ?? $this->logoUrl(),
                'width' => 1200,
                'height' => 630,
            ],
            'description' => $article['description'] ?? $article['excerpt'] ?? '',
            'mainEntityOfPage' => [
                '@type' => 'WebPage',
                '@id' => url()->current(),
            ],
            'articleSection' => 'Sindh News',
            'inLanguage' => app()->getLocale(),
        ];

        return $this->encodeSchema($schema);
    }

    public function generateOrganizationSchema(): string
    {
        $schema = [
            '@context' => 'https://schema.org',
            '@type' => 'NewsMediaOrganization',
            'name' => $this->siteName(),
            'url' => url('/'),
            'logo' => $this->logoUrl(),
            'description' => $this->siteDescription(),
            'sameAs' => $this->socialUrls(),
            'foundingDate' => '2020',
            'areaServed' => [
                '@type' => 'AdministrativeArea',
                'name' => 'Sindh, Pakistan',
            ],
        ];

        return $this->encodeSchema($schema);
    }

    public function generateWebSiteSchema(): string
    {
        $schema = [
            '@context' => 'https://schema.org',
            '@type' => 'WebSite',
            'name' => $this->siteName(),
            'url' => url('/'),
            'description' => $this->siteDescription(),
            'inLanguage' => ['en', 'sd', 'ur'],
            'publisher' => $this->publisherSchema(),
            'potentialAction' => [
                '@type' => 'SearchAction',
                'target' => url('/posts?search={search_term_string}'),
                'query-input' => 'required name=search_term_string',
            ],
        ];

        return $this->encodeSchema($schema);
    }

    /**
     * @param  list<array{name: string, url: string}>  $items
     */
    public function generateBreadcrumbSchema(array $items): string
    {
        $list = [];
        foreach ($items as $index => $item) {
            $list[] = [
                '@type' => 'ListItem',
                'position' => $index + 1,
                'name' => $item['name'],
                'item' => $item['url'],
            ];
        }

        return $this->encodeSchema([
            '@context' => 'https://schema.org',
            '@type' => 'BreadcrumbList',
            'itemListElement' => $list,
        ]);
    }

    /**
     * @param  array<string, mixed>  $article
     */
    public function generateArticleSchema(array $article): string
    {
        return $this->encodeSchema([
            '@context' => 'https://schema.org',
            '@type' => 'Article',
            'headline' => $article['title'] ?? '',
            'description' => $article['description'] ?? '',
            'image' => $article['image'] ?? $this->logoUrl(),
            'datePublished' => $article['published_at'] ?? null,
            'dateModified' => $article['updated_at'] ?? $article['published_at'] ?? null,
            'author' => [
                '@type' => 'Organization',
                'name' => $this->siteName(),
            ],
            'publisher' => $this->publisherSchema(),
            'mainEntityOfPage' => [
                '@type' => 'WebPage',
                '@id' => $article['url'] ?? url()->current(),
            ],
            'articleSection' => $article['section'] ?? 'Sindh',
            'inLanguage' => app()->getLocale(),
        ]);
    }

    public function generateWebPageSchema(
        string $title,
        string $description,
        string $url,
        ?string $publishedAt = null,
        ?string $modifiedAt = null,
    ): string {
        $schema = [
            '@context' => 'https://schema.org',
            '@type' => 'WebPage',
            'name' => $title,
            'description' => $description,
            'url' => $url,
            'inLanguage' => app()->getLocale(),
            'isPartOf' => [
                '@type' => 'WebSite',
                'name' => $this->siteName(),
                'url' => url('/'),
            ],
        ];

        if ($publishedAt) {
            $schema['datePublished'] = $publishedAt;
        }
        if ($modifiedAt) {
            $schema['dateModified'] = $modifiedAt;
        }

        return $this->encodeSchema($schema);
    }

    /**
     * @param  array<string, mixed>  $person
     */
    public function generatePersonSchema(array $person): string
    {
        return $this->encodeSchema([
            '@context' => 'https://schema.org',
            '@type' => 'Person',
            'name' => $person['name'] ?? '',
            'description' => $person['bio'] ?? '',
            'url' => $person['url'] ?? url('/'),
            'image' => $person['avatar'] ?? $this->logoUrl(),
        ]);
    }

    /**
     * @param  array<string, mixed>  $schema
     */
    public function encodeSchema(array $schema): string
    {
        return json_encode($schema, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    }

    /**
     * @param  list<string>  $schemas
     */
    public function encodeSchemas(array $schemas): string
    {
        $decoded = array_map(fn (string $json) => json_decode($json, true), $schemas);
        $decoded = array_values(array_filter($decoded));

        if (count($decoded) === 1) {
            return json_encode($decoded[0], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        }

        return json_encode([
            '@context' => 'https://schema.org',
            '@graph' => $decoded,
        ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    }

    /** @return array<string, mixed> */
    protected function publisherSchema(): array
    {
        return [
            '@type' => 'Organization',
            'name' => $this->siteName(),
            'url' => url('/'),
            'logo' => [
                '@type' => 'ImageObject',
                'url' => $this->logoUrl(),
            ],
        ];
    }

    protected function sectionKeywords(string $apiId): string
    {
        return match ($apiId) {
            'history' => 'Sindh history, Indus Valley Civilization, Mohenjo-daro, Makli Necropolis, ancient Sindh, archaeological sites Pakistan',
            'culture' => 'Sindhi culture, Ajrak, Sindhi topi, Sindhi music, Sufi Sindh, Sindhi festivals, Sindhi traditions, Sindhi language',
            'geography' => 'geography of Sindh, Indus River, Thar Desert, Kirthar Mountains, Karachi, Hyderabad Sindh, Sindh landscapes',
            'post', 'posts', 'blog', 'blogs' => 'Sindh news, Sindh politics, Karachi news, Hyderabad news, Sindhi stories, Pakistan news',
            default => GlobalSetting::getSetting('default_meta_keywords', 'Sindh, Sindhi culture, Pakistan'),
        };
    }

    protected function sectionLabel(string $apiId): string
    {
        return match ($apiId) {
            'history' => 'History of Sindh',
            'culture' => 'Sindhi Culture',
            'geography' => 'Geography of Sindh',
            'post', 'posts', 'blog', 'blogs' => 'Sindh News',
            default => 'Sindh',
        };
    }

    /**
     * @param  list<mixed>  $values
     */
    protected function firstNonEmpty(array $values, string $fallback): string
    {
        foreach ($values as $value) {
            if ($value !== null && trim((string) $value) !== '') {
                return trim((string) $value);
            }
        }

        return $fallback;
    }

    protected function decodeJsonField(mixed $value): array
    {
        if (is_array($value)) {
            return $value;
        }
        if (is_string($value) && $value !== '') {
            $decoded = json_decode($value, true);

            return is_array($decoded) ? $decoded : [];
        }

        return [];
    }
}
