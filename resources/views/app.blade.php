<!DOCTYPE html>
@php
    $translationService = app(\App\Services\TranslationService::class);
    $currentLang = $translationService->getCurrentLanguage();
    $direction = $currentLang && $currentLang->is_rtl ? 'rtl' : 'ltr';
    $locale = $currentLang ? $currentLang->code : app()->getLocale();
    // Public pages use a fixed light palette; dark mode only applies to the admin area.
    $component = $page['component'] ?? '';
    $lightLocked = str_starts_with($component, 'Public/')
        || str_starts_with($component, 'Frontend/')
        || ($component === 'Error' && ($page['props']['context'] ?? null) !== 'admin');
@endphp
<html lang="{{ str_replace('_', '-', $locale) }}" dir="{{ $direction }}" @class(['dark' => ! $lightLocked && ($appearance ?? 'system') == 'dark']) @if ($lightLocked) data-theme-lock="light" @endif>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="theme-color" content="#0e0e45">
        <meta name="csrf-token" content="{{ csrf_token() }}">

        {{-- Inline script to detect system dark mode preference and apply it immediately --}}
        <script>
            (function() {
                const appearance = '{{ $appearance ?? "system" }}';

                if (appearance === 'system' && document.documentElement.dataset.themeLock !== 'light') {
                    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

                    if (prefersDark) {
                        document.documentElement.classList.add('dark');
                    }
                }

                // Ensure language and direction attributes are set immediately before React loads
                // These will be maintained by React's LanguageContext after initialization
                const preservedDir = '{{ $direction }}';
                const preservedLang = '{{ str_replace("_", "-", $locale) }}';
                
                if (preservedDir && document.documentElement.getAttribute('dir') !== preservedDir) {
                    document.documentElement.setAttribute('dir', preservedDir);
                }
                if (preservedLang && document.documentElement.getAttribute('lang') !== preservedLang) {
                    document.documentElement.setAttribute('lang', preservedLang);
                }
            })();
        </script>

        {{-- Inline style to set the HTML background color based on our theme in app.css --}}
        <style>
            html {
                background-color: #fbf9f4;
            }

            html.dark {
                background-color: #0e0d16;
            }
        </style>

        <title data-inertia>{{ config('app.name', 'Laravel') }}</title>

        {{-- Use asset() with file modification time to bust browser cache when favicons change --}}
        {{-- Use a routed favicon path to avoid server returning 404 for the direct `favicon.ico` request on some setups --}}
        <link rel="icon" href="{{ asset('app-favicon.ico') }}?v={{ file_exists(public_path('favicon.ico')) ? filemtime(public_path('favicon.ico')) : time() }}" sizes="any">
        <link rel="icon" href="{{ asset('favicon.svg') }}?v={{ file_exists(public_path('favicon.svg')) ? filemtime(public_path('favicon.svg')) : time() }}" type="image/svg+xml">
        <link rel="apple-touch-icon" href="{{ asset('apple-touch-icon.png') }}?v={{ file_exists(public_path('apple-touch-icon.png')) ? filemtime(public_path('apple-touch-icon.png')) : time() }}">


        {{-- Public fonts: preload the current language's faces, then the versioned font stylesheet --}}
        @php
            $fontService = app(\App\Services\FontService::class);
            $fontPreloads = request()->is('admin*') ? [] : $fontService->preloads($currentLang);
        @endphp
        @foreach ($fontPreloads as $preload)
            <link rel="preload" href="{{ $preload['href'] }}" as="font" type="{{ $preload['type'] }}" crossorigin>
        @endforeach
        <link rel="stylesheet" href="{{ route('fonts.css', ['v' => $fontService->version()]) }}">

        {{-- Guests get public route names only (config/ziggy.php) --}}
        @routes(auth()->check() ? null : 'public')
        @viteReactRefresh
        @vite(['resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        @inertiaHead
    </head>
    <body class="font-sans antialiased">
        @inertia
    </body>
</html>
