<?php

namespace App\Traits;

use App\Services\UrlStructureService;
use App\Models\GlobalSetting;

trait HasFrontendUrl
{
    /**
     * Generate the frontend URL for this model
     */
    public function getFrontendUrl(?string $pattern = null): string
    {
        $urlService = app(UrlStructureService::class);

        // Determine the model type
        $modelType = strtolower(class_basename($this));

        switch ($modelType) {
            case 'post':
                return $urlService->generatePostUrl($this, $pattern);
            case 'page':
                return $urlService->generatePageUrl($this, $pattern);
            default:
                // For dynamic content types
                if (method_exists($this, 'contentType')) {
                    return $urlService->generateContentManagerUrl($this, $this->contentType);
                }

                // Fallback to basic slug-based URL
                return '/' . ($this->slug ?? $this->id);
        }
    }

    /**
     * Get the route key name based on URL structure settings
     */
    public function getRouteKeyName(): string
    {
        $structureType = GlobalSetting::getSetting('url_structure_type', 'slug');

        // For content types that use api_id
        if (method_exists($this, 'api_id') && isset($this->api_id)) {
            return 'api_id';
        }

        // Default behavior based on global setting
        return $structureType === 'id' ? 'id' : 'slug';
    }

    /**
     * Generate URL with specific pattern
     */
    public function getUrlWithPattern(string $pattern): string
    {
        return $this->getFrontendUrl($pattern);
    }

    /**
     * Get all available URL patterns for this model type
     */
    public function getAvailableUrlPatterns(): array
    {
        $urlService = app(UrlStructureService::class);
        $modelType = strtolower(class_basename($this));

        return $urlService->getAvailablePatterns($modelType);
    }
}
