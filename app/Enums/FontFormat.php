<?php

namespace App\Enums;

enum FontFormat: string
{
    case TTF = 'ttf';
    case OTF = 'otf';
    case WOFF = 'woff';
    case WOFF2 = 'woff2';
    case SVG = 'svg';
    case EOT = 'eot';

    /**
     * Get all input formats
     */
    public static function inputFormats(): array
    {
        return [
            self::TTF->value,
            self::OTF->value,
        ];
    }

    /**
     * Get all output formats
     */
    public static function outputFormats(): array
    {
        return [
            self::WOFF->value,
            self::WOFF2->value,
            self::SVG->value,
            self::EOT->value,
        ];
    }

    /**
     * Get all supported formats
     */
    public static function allFormats(): array
    {
        return [
            self::TTF->value,
            self::OTF->value,
            self::WOFF->value,
            self::WOFF2->value,
            self::SVG->value,
            self::EOT->value,
        ];
    }

    /**
     * Get recommended formats for web use
     */
    public static function recommendedFormats(): array
    {
        return [
            self::WOFF->value,
            self::WOFF2->value,
        ];
    }

    /**
     * Get format display name
     */
    public function displayName(): string
    {
        return match($this) {
            self::TTF => 'TrueType Font',
            self::OTF => 'OpenType Font',
            self::WOFF => 'Web Open Font Format',
            self::WOFF2 => 'Web Open Font Format 2.0',
            self::SVG => 'Scalable Vector Graphics Font',
            self::EOT => 'Embedded OpenType',
        };
    }

    /**
     * Get format description
     */
    public function description(): string
    {
        return match($this) {
            self::TTF => 'Standard desktop font format',
            self::OTF => 'Advanced desktop font format with extended features',
            self::WOFF => 'Compressed web font format with wide browser support',
            self::WOFF2 => 'Latest compressed web font format with best compression',
            self::SVG => 'Vector-based font format for legacy iOS and special cases',
            self::EOT => 'Legacy web font format for Internet Explorer',
        };
    }

    /**
     * Check if format is input format
     */
    public function isInputFormat(): bool
    {
        return in_array($this->value, self::inputFormats());
    }

    /**
     * Check if format is output format
     */
    public function isOutputFormat(): bool
    {
        return in_array($this->value, self::outputFormats());
    }

    /**
     * Check if format is recommended for web use
     */
    public function isRecommended(): bool
    {
        return in_array($this->value, self::recommendedFormats());
    }
}
