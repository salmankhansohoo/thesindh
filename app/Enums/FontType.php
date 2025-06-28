<?php

namespace App\Enums;

enum FontType: string
{
    case LOCAL = 'local';
    case UPLOADED = 'uploaded';
    case WEB_FONT = 'web_font';

    /**
     * Get all font types
     */
    public static function all(): array
    {
        return [
            self::LOCAL->value,
            self::UPLOADED->value,
            self::WEB_FONT->value,
        ];
    }

    /**
     * Get font types that require file uploads
     */
    public static function fileBasedTypes(): array
    {
        return [
            self::LOCAL->value,
            self::UPLOADED->value,
        ];
    }

    /**
     * Get font types that use URLs
     */
    public static function urlBasedTypes(): array
    {
        return [
            self::WEB_FONT->value,
        ];
    }

    /**
     * Check if font type requires a file
     */
    public function requiresFile(): bool
    {
        return in_array($this->value, self::fileBasedTypes());
    }

    /**
     * Check if font type requires a URL
     */
    public function requiresUrl(): bool
    {
        return in_array($this->value, self::urlBasedTypes());
    }

    /**
     * Get display name for font type
     */
    public function displayName(): string
    {
        return match($this) {
            self::LOCAL => 'Local Font',
            self::UPLOADED => 'Uploaded Font',
            self::WEB_FONT => 'Web Font',
        };
    }

    /**
     * Get description for font type
     */
    public function description(): string
    {
        return match($this) {
            self::LOCAL => 'Font files stored in the public fonts directory',
            self::UPLOADED => 'Font files uploaded by users and stored in storage',
            self::WEB_FONT => 'Font loaded from external sources like Google Fonts',
        };
    }
}
