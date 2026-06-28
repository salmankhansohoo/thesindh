<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Default AI Provider
    |--------------------------------------------------------------------------
    | Supported: "gemini", "openai", "anthropic", "deepl", "azure", "libretranslate"
    */
    'default_provider' => env('AI_TRANSLATION_PROVIDER', 'gemini'),

    /*
    |--------------------------------------------------------------------------
    | AI Providers Configuration
    |--------------------------------------------------------------------------
    */
    'providers' => [

        'gemini' => [
            'name'    => 'Google Gemini',
            'api_key' => env('GEMINI_API_KEY'),
            'model'   => env('GEMINI_MODEL', 'gemini-1.5-flash'),
            'base_url' => 'https://generativelanguage.googleapis.com/v1beta/models',
        ],

        'openai' => [
            'name'    => 'OpenAI',
            'api_key' => env('OPENAI_API_KEY'),
            'model'   => env('OPENAI_MODEL', 'gpt-4o-mini'),
            'base_url' => 'https://api.openai.com/v1',
        ],

        'anthropic' => [
            'name'    => 'Anthropic Claude',
            'api_key' => env('ANTHROPIC_API_KEY'),
            'model'   => env('ANTHROPIC_MODEL', 'claude-3-haiku-20240307'),
            'base_url' => 'https://api.anthropic.com/v1',
        ],

        'deepl' => [
            'name'    => 'DeepL',
            'api_key' => env('DEEPL_API_KEY'),
            'free_tier' => env('DEEPL_FREE_TIER', false),
            'base_url' => env('DEEPL_FREE_TIER', false)
                ? 'https://api-free.deepl.com/v2'
                : 'https://api.deepl.com/v2',
        ],

        'azure' => [
            'name'       => 'Azure Translator',
            'api_key'    => env('AZURE_TRANSLATOR_KEY'),
            'region'     => env('AZURE_TRANSLATOR_REGION', 'eastus'),
            'base_url'   => 'https://api.cognitive.microsofttranslator.com',
        ],

        'libretranslate' => [
            'name'    => 'LibreTranslate',
            'api_key' => env('LIBRETRANSLATE_API_KEY', ''),
            'base_url' => env('LIBRETRANSLATE_URL', 'https://libretranslate.com'),
        ],

    ],

    /*
    |--------------------------------------------------------------------------
    | Default source language for translation
    |--------------------------------------------------------------------------
    */
    'source_language' => env('AI_SOURCE_LANGUAGE', 'en'),

    /*
    |--------------------------------------------------------------------------
    | Batch size for bulk translation requests
    |--------------------------------------------------------------------------
    */
    'batch_size' => env('AI_BATCH_SIZE', 10),

];
