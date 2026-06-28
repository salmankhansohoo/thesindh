<?php

namespace App\Services;

class SeoService
{
    /**
     * Generate NewsArticle JSON-LD schema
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
            'publisher' => [
                '@type' => 'NewsMediaOrganization',
                'name' => 'The Sindh',
                'url' => url('/'),
                'logo' => [
                    '@type' => 'ImageObject',
                    'url' => url('/images/logo.png'),
                    'width' => 600,
                    'height' => 60,
                ],
            ],
            'image' => [
                '@type' => 'ImageObject',
                'url' => $article['image'] ?? $article['featured_image'] ?? url('/images/logo.png'),
                'width' => 1200,
                'height' => 630,
            ],
            'description' => $article['description'] ?? $article['excerpt'] ?? '',
            'mainEntityOfPage' => url()->current(),
        ];

        return json_encode($schema, JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
    }

    /**
     * Generate NewsMediaOrganization JSON-LD for homepage
     */
    public function generateOrganizationSchema(): string
    {
        $schema = [
            '@context' => 'https://schema.org',
            '@type' => 'NewsMediaOrganization',
            'name' => 'The Sindh',
            'url' => url('/'),
            'logo' => url('/images/logo.png'),
            'description' => 'Sindh\'s trusted source for breaking news, politics, culture, and economy.',
            'sameAs' => [
                'https://facebook.com/thesindh',
                'https://twitter.com/thesindh',
                'https://youtube.com/thesindh',
                'https://instagram.com/thesindh',
            ],
            'foundingDate' => '2020',
            'areaServed' => [
                '@type' => 'AdministrativeArea',
                'name' => 'Sindh, Pakistan',
            ],
        ];

        return json_encode($schema, JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
    }
}
