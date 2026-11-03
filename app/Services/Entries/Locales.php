<?php

namespace App\Services\Entries;

use App\Models\Language;
use Illuminate\Support\Facades\Schema;

/**
 * The site's languages as entries see them: the base language (the frontend default, as the
 * content manager's first tab uses today) and the other active frontend languages.
 */
class Locales
{
    private ?string $base = null;

    /** @var list<string>|null */
    private ?array $active = null;

    public function base(): string
    {
        if ($this->base !== null) {
            return $this->base;
        }

        if (! Schema::hasTable('languages')) {
            return $this->base = config('app.locale', 'en');
        }

        $frontend = Language::query()->where('is_active', true)->where('is_frontend_active', true);

        return $this->base = (clone $frontend)->where('is_frontend_default', true)->value('code')
            ?? (clone $frontend)->where('is_default', true)->value('code')
            ?? (clone $frontend)->orderBy('sort_order')->value('code')
            ?? config('app.locale', 'en');
    }

    /**
     * @return list<string>
     */
    public function active(): array
    {
        if ($this->active !== null) {
            return $this->active;
        }

        $codes = Schema::hasTable('languages')
            ? Language::query()->where('is_active', true)->where('is_frontend_active', true)->orderBy('sort_order')->pluck('code')->all()
            : [];

        return $this->active = array_values(array_unique([$this->base(), ...$codes]));
    }

    public function isActive(string $locale): bool
    {
        return in_array($locale, $this->active(), true);
    }
}
