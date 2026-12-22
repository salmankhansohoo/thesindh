<?php

namespace App\Services\Content;

use Symfony\Component\HtmlSanitizer\HtmlSanitizerConfig;
use Symfony\Component\HtmlSanitizer\Visitor\AttributeSanitizer\AttributeSanitizerInterface;

/**
 * Lets an <iframe> through only when it shows one of the video players in
 * resources/data/embed-providers.json (the editor and the public pages read the same list).
 */
class EmbedSource implements AttributeSanitizerInterface
{
    /** @var list<string>|null */
    private static ?array $prefixes = null;

    public function getSupportedElements(): ?array
    {
        return ['iframe'];
    }

    public function getSupportedAttributes(): ?array
    {
        return ['src'];
    }

    public function sanitizeAttribute(string $element, string $attribute, string $value, HtmlSanitizerConfig $config): ?string
    {
        return self::isAllowed($value) ? $value : null;
    }

    public static function isAllowed(string $url): bool
    {
        self::$prefixes ??= array_column(json_decode((string) file_get_contents(resource_path('data/embed-providers.json')), true), 'src');

        foreach (self::$prefixes as $prefix) {
            if (str_starts_with($url, $prefix)) {
                return true;
            }
        }

        return false;
    }
}
