<?php

namespace App\Contracts;

interface AIProviderInterface
{
    /**
     * Translate a single piece of text.
     */
    public function translate(string $text, string $targetLanguage, string $sourceLanguage = 'en'): string;

    /**
     * Translate multiple texts in one call where the provider supports it.
     * Returns an array in the same order as input.
     *
     * @param string[] $texts
     * @return string[]
     */
    public function batchTranslate(array $texts, string $targetLanguage, string $sourceLanguage = 'en'): array;

    /**
     * Human-readable provider name.
     */
    public function getName(): string;

    /**
     * Identifier slug used in config and database (e.g. "gemini").
     */
    public function getKey(): string;

    /**
     * Whether the provider is configured and ready to use.
     */
    public function isAvailable(): bool;

    /**
     * Return the active model / engine name (used for logging).
     */
    public function getModel(): string;
}
