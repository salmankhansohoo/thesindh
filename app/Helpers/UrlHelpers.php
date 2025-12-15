<?php

if (!function_exists('frontend_url')) {
    /**
     * Generate a frontend URL for a model
     */
    function frontend_url($model, ?string $pattern = null): string
    {
        if (method_exists($model, 'getFrontendUrl')) {
            return $model->getFrontendUrl($pattern);
        }

        // Fallback for models without the trait
        $urlService = app(\App\Services\UrlStructureService::class);
        $modelType = strtolower(class_basename($model));

        switch ($modelType) {
            case 'post':
                return $urlService->generatePostUrl($model, $pattern);
            case 'page':
                return $urlService->generatePageUrl($model, $pattern);
            default:
                return '/' . ($model->slug ?? $model->id);
        }
    }
}

if (!function_exists('content_url')) {
    /**
     * Generate a URL for dynamic content
     */
    function content_url($content, $contentType): string
    {
        $urlService = app(\App\Services\UrlStructureService::class);
        return $urlService->generateContentManagerUrl($content, $contentType);
    }
}

if (!function_exists('url_pattern_preview')) {
    /**
     * Generate a preview URL for a given pattern
     */
    function url_pattern_preview(string $pattern, string $type = 'post'): string
    {
        $urlService = app(\App\Services\UrlStructureService::class);

        // Create a mock object for preview
        $mockData = (object) [
            'id' => 123,
            'slug' => 'sample-post',
            'title' => 'Sample Post',
            'created_at' => now(),
        ];

        return $urlService->processPattern($pattern, $mockData, $type);
    }
}
