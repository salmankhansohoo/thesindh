<?php

namespace App\Services\Entries;

use App\Models\Entries\Entry;
use App\Services\SeoService;

/**
 * Public URL of a shared entry in a language. The base language keeps today's addresses (the same
 * rules as SeoService::publicEntryUrl, with the language's slug); other languages are prefixed
 * with their code (decision F5: Sindhi at the root, /en and /ur).
 */
class EntryUrls
{
    public function __construct(private Locales $locales, private SeoService $seo) {}

    public function for(Entry $entry, ?string $locale = null): ?string
    {
        $locale ??= $this->locales->base();
        $localization = $entry->localization($locale);
        if (! $localization) {
            return null;
        }

        $url = $this->seo->publicEntryUrl($entry->contentType, (object) [
            'id' => $entry->id,
            'slug' => $localization->slug,
            'created_at' => $entry->created_at,
            'published_at' => $entry->published_at,
        ]);

        if ($locale === $this->locales->base()) {
            return $url;
        }

        $root = rtrim(url('/'), '/');

        return $root.'/'.$locale.substr($url, strlen($root));
    }
}
