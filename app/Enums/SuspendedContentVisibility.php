<?php

namespace App\Enums;

enum SuspendedContentVisibility: string
{
    case Visible = 'visible';
    case Hidden = 'hidden';

    public function label(): string
    {
        return match ($this) {
            self::Visible => 'Keep publications visible',
            self::Hidden => 'Hide publications',
        };
    }

    public function description(): string
    {
        return match ($this) {
            self::Visible => 'Published blogs, culture, history, and other entries remain on the public site.',
            self::Hidden => 'Published entries are removed from listings, search, sitemaps, and direct public URLs.',
        };
    }

    /**
     * @return list<string>
     */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }

    /**
     * @return list<array{value: string, label: string, description: string}>
     */
    public static function toSelectOptions(): array
    {
        return array_map(
            fn (self $visibility) => [
                'value' => $visibility->value,
                'label' => $visibility->label(),
                'description' => $visibility->description(),
            ],
            self::cases()
        );
    }

    public static function tryFromValue(?string $value, self $default = self::Visible): self
    {
        if ($value === null || $value === '') {
            return $default;
        }

        return self::tryFrom($value) ?? $default;
    }
}
