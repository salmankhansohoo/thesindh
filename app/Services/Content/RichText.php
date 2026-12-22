<?php

namespace App\Services\Content;

use Symfony\Component\HtmlSanitizer\HtmlSanitizer;
use Symfony\Component\HtmlSanitizer\HtmlSanitizerAction;
use Symfony\Component\HtmlSanitizer\HtmlSanitizerConfig;

/**
 * Rich text fields hold the editor's HTML (4.1). It is cleaned here every time it is saved, so
 * whatever a browser sends, only the elements the editor makes are stored: no scripts, event
 * handlers, inline styles or frames from unknown sites. Older articles are Markdown; that is left
 * as it is (it is rendered with raw HTML turned off) until someone edits it in the new editor.
 */
class RichText
{
    /** Field types whose values are cleaned. */
    public const FIELD_TYPES = ['richtext', 'markdown'];

    private static ?HtmlSanitizer $sanitizer = null;

    public static function clean(mixed $value): mixed
    {
        if (! is_string($value) || ! self::isHtml($value)) {
            return $value;
        }

        // The sanitizer writes these harmless characters as entities; keep the text readable.
        return strtr(self::sanitizer()->sanitizeFor('div', $value), [
            '&#039;' => "'", '&#61;' => '=', '&#43;' => '+', '&#64;' => '@',
        ]);
    }

    /**
     * The words a reader sees, with a space between blocks.
     */
    public static function plainText(?string $value): string
    {
        $text = html_entity_decode(strip_tags((string) preg_replace('/<(?=[a-z\/!])/i', ' <', (string) $value)), ENT_QUOTES | ENT_HTML5, 'UTF-8');

        return trim((string) preg_replace('/\s+/u', ' ', $text));
    }

    /**
     * Minutes to read a rich text, at 200 words a minute. Counts words in any script (PHP's
     * str_word_count only knows Latin letters).
     */
    public static function readingMinutes(?string $value): int
    {
        return max(1, (int) ceil(preg_match_all('/[\p{L}\p{N}][\p{L}\p{M}\p{N}\'’_-]*/u', self::plainText($value)) / 200));
    }

    /**
     * Same test as looksLikeHtml() in resources/js/lib/rich-text.ts, except that any tag counts, so
     * nothing a browser could treat as HTML is stored uncleaned.
     */
    public static function isHtml(string $value): bool
    {
        return preg_match('/<[a-z!\/]/i', $value) === 1;
    }

    private static function sanitizer(): HtmlSanitizer
    {
        if (self::$sanitizer) {
            return self::$sanitizer;
        }

        $config = (new HtmlSanitizerConfig)
            ->defaultAction(HtmlSanitizerAction::Block) // unknown tags go, their text stays
            ->withMaxInputLength(-1)                    // the default cuts articles off at 20,000 bytes
            ->allowLinkSchemes(['http', 'https', 'mailto', 'tel'])
            ->allowRelativeLinks()
            ->allowMediaSchemes(['http', 'https'])
            ->allowRelativeMedias()
            ->withAttributeSanitizer(new EmbedSource);

        foreach (['script', 'style', 'noscript', 'template', 'object', 'embed', 'form', 'input', 'button', 'select', 'textarea', 'svg', 'math', 'title'] as $element) {
            $config = $config->dropElement($element);
        }

        $block = ['dir', 'lang', 'data-type', 'data-align'];
        foreach ([
            'p' => $block, 'h2' => [...$block, 'id'], 'h3' => [...$block, 'id'], 'h4' => [...$block, 'id'],
            'ul' => $block, 'ol' => [...$block, 'start', 'type'], 'li' => [...$block, 'id'],
            'blockquote' => [...$block, 'cite'], 'pre' => $block, 'hr' => [], 'br' => [],
            'strong' => [], 'b' => [], 'em' => [], 'i' => [], 'u' => [], 's' => [], 'sub' => [], 'sup' => ['data-type', 'id'],
            'code' => ['class'], 'span' => ['dir', 'lang', 'data-type'],
            'a' => ['href', 'target', 'rel', 'title', 'dir', 'id', 'class', 'data-type', 'data-entry-id', 'data-entry-type', 'data-note', 'data-source-id', 'data-locator'],
            'figure' => [...$block, 'data-media-id', 'data-size'], 'figcaption' => ['dir', 'lang'],
            'img' => ['src', 'alt', 'width', 'height', 'loading', 'title'],
            'div' => [...$block, 'data-provider', 'data-media-id'],
            'aside' => [...$block, 'data-variant'], 'section' => $block,
            'iframe' => ['src', 'title', 'allow', 'allowfullscreen', 'loading', 'referrerpolicy'],
            'table' => $block, 'thead' => [], 'tbody' => [], 'tr' => [], 'colgroup' => [], 'col' => ['span'],
            'th' => ['colspan', 'rowspan', 'scope', 'dir'], 'td' => ['colspan', 'rowspan', 'dir'],
        ] as $element => $attributes) {
            $config = $config->allowElement($element, $attributes);
        }

        return self::$sanitizer = new HtmlSanitizer($config);
    }
}
