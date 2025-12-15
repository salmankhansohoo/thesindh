<?php

namespace App\Enums;

enum LanguageDisplayMode: string
{
    case FLAG = 'flag';
    case CODE = 'code';
    case TITLE = 'title';
    case FLAG_CODE = 'flag_code';
    case FLAG_TITLE = 'flag_title';
    case CODE_TITLE = 'code_title';
    case ALL = 'all';

    /**
     * Get display name for the mode
     */
    public function displayName(): string
    {
        return match($this) {
            self::FLAG => 'Flag Only',
            self::CODE => 'Code Only',
            self::TITLE => 'Title Only',
            self::FLAG_CODE => 'Flag + Code',
            self::FLAG_TITLE => 'Flag + Title',
            self::CODE_TITLE => 'Code + Title',
            self::ALL => 'Flag + Code + Title',
        };
    }

    /**
     * Check if mode includes flag
     */
    public function includesFlag(): bool
    {
        return in_array($this, [
            self::FLAG,
            self::FLAG_CODE,
            self::FLAG_TITLE,
            self::ALL,
        ]);
    }

    /**
     * Check if mode includes code
     */
    public function includesCode(): bool
    {
        return in_array($this, [
            self::CODE,
            self::FLAG_CODE,
            self::CODE_TITLE,
            self::ALL,
        ]);
    }

    /**
     * Check if mode includes title
     */
    public function includesTitle(): bool
    {
        return in_array($this, [
            self::TITLE,
            self::FLAG_TITLE,
            self::CODE_TITLE,
            self::ALL,
        ]);
    }

    /**
     * Get all available modes
     */
    public static function all(): array
    {
        return [
            self::FLAG->value,
            self::CODE->value,
            self::TITLE->value,
            self::FLAG_CODE->value,
            self::FLAG_TITLE->value,
            self::CODE_TITLE->value,
            self::ALL->value,
        ];
    }
}
