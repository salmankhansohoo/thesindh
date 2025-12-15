<?php

namespace App\Services;

use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class IconRenderService
{
    /**
     * Render a Lucide icon as SVG HTML
     */
    public function renderIcon(string $iconName, array $attributes = []): string
    {
        try {
            // Default attributes for Lucide icons
            $defaultAttributes = [
                'xmlns' => 'http://www.w3.org/2000/svg',
                'width' => '24',
                'height' => '24',
                'viewBox' => '0 0 24 24',
                'fill' => 'none',
                'stroke' => 'currentColor',
                'stroke-width' => '2',
                'stroke-linecap' => 'round',
                'stroke-linejoin' => 'round',
            ];

            // Merge with provided attributes
            $attributes = array_merge($defaultAttributes, $attributes);

            // Get the SVG path data for the icon
            $pathData = $this->getIconPathData($iconName);
            
            if (!$pathData) {
                // Return a fallback icon if the icon is not found
                return $this->renderFallbackIcon($attributes);
            }

            // Build the SVG HTML
            $svgAttributes = $this->buildAttributesString($attributes);
            
            return "<svg {$svgAttributes}>{$pathData}</svg>";
            
        } catch (\Exception $e) {
            Log::error("Failed to render icon {$iconName}: " . $e->getMessage());
            return $this->renderFallbackIcon($attributes);
        }
    }

    /**
     * Get the path data for a specific icon
     */
    private function getIconPathData(string $iconName): ?string
    {
        // Load the icon data from the JSON file
        $jsonPath = base_path('lucide-icons.json');
        if (!file_exists($jsonPath)) {
            return null;
        }

        $icons = json_decode(file_get_contents($jsonPath), true);
        
        // Find the icon by name
        $icon = collect($icons)->firstWhere('name', $iconName);
        
        if (!$icon || !isset($icon['svg'])) {
            return null;
        }

        return $icon['svg'];
    }

    /**
     * Render a fallback icon (simple circle)
     */
    private function renderFallbackIcon(array $attributes): string
    {
        $svgAttributes = $this->buildAttributesString($attributes);
        return "<svg {$svgAttributes}><circle cx=\"12\" cy=\"12\" r=\"10\"/></svg>";
    }

    /**
     * Build attributes string for SVG
     */
    private function buildAttributesString(array $attributes): string
    {
        return collect($attributes)
            ->map(function ($value, $key) {
                return "{$key}=\"" . htmlspecialchars($value) . "\"";
            })
            ->implode(' ');
    }

    /**
     * Render multiple icons with their HTML
     */
    public function renderIconsForApi(array $icons, array $attributes = []): array
    {
        return collect($icons)->map(function ($icon) use ($attributes) {
            $iconData = $icon instanceof \Illuminate\Database\Eloquent\Model 
                ? $icon->toArray() 
                : $icon;
            
            // Add the rendered SVG HTML
            $iconData['svg_html'] = $this->renderIcon($iconData['name'], $attributes);
            
            return $iconData;
        })->toArray();
    }

    /**
     * Get icon data with rendered HTML for a specific icon
     */
    public function getIconWithHtml(string $iconName, array $attributes = []): ?array
    {
        $jsonPath = base_path('lucide-icons.json');
        if (!file_exists($jsonPath)) {
            return null;
        }

        $icons = json_decode(file_get_contents($jsonPath), true);
        $icon = collect($icons)->firstWhere('name', $iconName);
        
        if (!$icon) {
            return null;
        }

        $icon['svg_html'] = $this->renderIcon($iconName, $attributes);
        return $icon;
    }
} 