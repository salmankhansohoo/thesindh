<!DOCTYPE html>
<html lang="{{ app()->getLocale() }}" dir="{{ ($currentLanguage['is_rtl'] ?? false) ? 'rtl' : 'ltr' }}">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>{{ $title ?? 'Coming Soon' }}</title>
    {{-- Favicon links (use routed ICO path to ensure a 200 response) --}}
    <link rel="icon" href="{{ asset('app-favicon.ico') }}?v={{ file_exists(public_path('favicon.ico')) ? filemtime(public_path('favicon.ico')) : time() }}" sizes="any">
    <link rel="icon" href="{{ asset('favicon.svg') }}?v={{ file_exists(public_path('favicon.svg')) ? filemtime(public_path('favicon.svg')) : time() }}" type="image/svg+xml">
    <link rel="apple-touch-icon" href="{{ asset('apple-touch-icon.png') }}?v={{ file_exists(public_path('apple-touch-icon.png')) ? filemtime(public_path('apple-touch-icon.png')) : time() }}">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
    @viteReactRefresh
    @vite('resources/css/app.css')
    @vite('resources/js/coming-soon.tsx')
    <style>
        /* Prevent FOUC */
        body {
            margin: 0;
            padding: 0;
            min-height: 100vh;
            background: linear-gradient(135deg, #450a0a 0%, #1e1b4b 100%);
        }
        #coming-soon-root {
            min-height: 100vh;
        }
    </style>
</head>
<body>
    <div 
        id="coming-soon-root"
        data-title="{{ $title ?? 'Coming Soon' }}"
        data-message="{{ $message ?? "We're working hard to bring you something amazing. Stay tuned!" }}"
        @if(!empty($launchDate)) data-launch-date="{{ $launchDate }}" @endif
        {{-- Debug: Uncomment to see the launch date in HTML source --}}
        {{-- <!-- Launch Date: {{ $launchDate ?? 'NOT SET' }} --> --}}
        data-show-countdown="{{ !empty($showCountdown) ? 'true' : 'true' }}"
        data-show-email-form="{{ !empty($showEmailForm) ? 'true' : 'false' }}"
        @if(!empty($languages)) data-languages="{{ base64_encode(json_encode($languages)) }}" @endif
        @if(!empty($currentLanguage)) data-current-language="{{ base64_encode(json_encode($currentLanguage)) }}" @endif
        @if(!empty($frontendTranslations)) data-translations="{{ base64_encode(json_encode($frontendTranslations)) }}" @endif
        @if(!empty($allFrontendTranslations)) data-all-translations="{{ base64_encode(json_encode($allFrontendTranslations)) }}" @endif
        data-chat-enabled="{{ !empty($chatEnabled) ? 'true' : 'false' }}"
        data-password-required="{{ !empty($passwordRequired) ? 'true' : 'false' }}"
    ></div>
</body>
</html>
