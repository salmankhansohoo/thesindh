<?php

namespace App\Services;

use App\Models\ContentType;
use App\Models\GlobalSetting;
use Carbon\Carbon;
use Illuminate\Support\Str;

class UrlStructureService
{
    /**
     * Available URL structure patterns similar to WordPress
     */
    public const PATTERNS = [
        'slug' => [
            'label' => 'Content name',
            'pattern' => '/{slug}',
            'example' => '/my-awesome-content',
        ],
        'id' => [
            'label' => 'Numeric ID',
            'pattern' => '/{id}',
            'example' => '/123',
        ],
        'date_slug' => [
            'label' => 'Date and name',
            'pattern' => '/{year}/{month}/{day}/{slug}',
            'example' => '/2025/06/21/my-awesome-content',
        ],
        'date_id' => [
            'label' => 'Date and ID',
            'pattern' => '/{year}/{month}/{day}/{id}',
            'example' => '/2025/06/21/123',
        ],
        'month_slug' => [
            'label' => 'Month and name',
            'pattern' => '/{year}/{month}/{slug}',
            'example' => '/2025/06/my-awesome-content',
        ],
        'category_slug' => [
            'label' => 'Category and name',
            'pattern' => '/{category}/{slug}',
            'example' => '/technology/my-awesome-content',
        ],
        'custom' => [
            'label' => 'Custom structure',
            'pattern' => '',
            'example' => 'Define your own pattern',
        ],
    ];

    /**
     * Generate URL for dynamic content based on content type settings
     */
    public function generateContentManagerUrl($content, ContentType $contentType): string
    {
        $pattern = $contentType->url_pattern ?: "/{$contentType->getFrontendSlug()}/{slug}";

        return $this->processPattern($pattern, $content, 'dynamic');
    }

    /**
     * Generate URL for posts (blogs)
     */
    public function generatePostUrl($post, ?string $pattern = null): string
    {
        $pattern = $pattern ?: GlobalSetting::getSetting('post_url_structure', '/blog/{slug}');

        return $this->processPattern($pattern, $post, 'post');
    }

    /**
     * Generate URL for pages
     */
    public function generatePageUrl($page, ?string $pattern = null): string
    {
        $pattern = $pattern ?: GlobalSetting::getSetting('page_url_structure', '/{slug}');

        return $this->processPattern($pattern, $page, 'page');
    }

    /**
     * Process the pattern and replace placeholders
     */
    public function processPattern(string $pattern, $model, string $type): string
    {
        $url = $pattern;

        // Get date components if model has timestamps
        if (method_exists($model, 'getAttribute') && $model->created_at) {
            $date = Carbon::parse($model->created_at);
            $url = str_replace([
                '{year}',
                '{month}',
                '{day}',
                '{monthname}',
            ], [
                $date->format('Y'),
                $date->format('m'),
                $date->format('d'),
                $date->format('F'),
            ], $url);
        }

        // Replace basic placeholders
        $replacements = [
            '{id}' => $model->id ?? '',
            '{slug}' => $model->slug ?? $this->generateSlug($model),
            '{title}' => $model->title ?? $model->name ?? '',
        ];

        // Type-specific replacements
        if ($type === 'dynamic' && method_exists($model, 'categories')) {
            $category = $model->categories()->first();
            $replacements['{category}'] = $category ? $category->slug : 'uncategorized';
        }

        // Apply replacements
        foreach ($replacements as $placeholder => $value) {
            $url = str_replace($placeholder, $value, $url);
        }

        // Clean up URL
        $url = preg_replace('/\/+/', '/', $url); // Remove multiple slashes
        $url = rtrim($url, '/'); // Remove trailing slash
        $url = $url ?: '/'; // Ensure at least root slash

        return $url;
    }

    /**
     * Generate slug from model if not exists
     */
    private function generateSlug($model): string
    {
        $title = $model->title ?? $model->name ?? 'untitled';

        return Str::slug($title);
    }

    /**
     * Get all available URL patterns for a given type
     */
    public function getAvailablePatterns(string $type = 'dynamic'): array
    {
        $patterns = self::PATTERNS;

        // Get custom patterns from settings
        $customPatterns = json_decode(
            GlobalSetting::getSetting('custom_url_patterns', '{}'),
            true
        );

        if (isset($customPatterns[$type])) {
            foreach ($customPatterns[$type] as $key => $pattern) {
                if (isset($patterns[$key])) {
                    $patterns[$key]['pattern'] = $pattern;
                }
            }
        }

        return $patterns;
    }

    /**
     * Save URL structure settings
     */
    public function saveUrlStructureSettings(array $settings): void
    {
        foreach ($settings as $key => $value) {
            GlobalSetting::setSetting($key, $value);
        }
    }

    /**
     * Get current URL structure settings
     */
    public function getCurrentSettings(): array
    {
        return [
            'url_structure_type' => GlobalSetting::getSetting('url_structure_type', 'slug'),
            'dynamic_content_url_structure' => GlobalSetting::getSetting('dynamic_content_url_structure', '/{slug}'),
            'date_format_for_urls' => GlobalSetting::getSetting('date_format_for_urls', 'Y/m/d'),
            'custom_url_patterns' => json_decode(
                GlobalSetting::getSetting('custom_url_patterns', '{}'),
                true
            ),
        ];
    }
}
