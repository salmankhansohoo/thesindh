import '../css/app.css';
import '../css/language.css';

import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';
import { initializeTheme } from './hooks/use-appearance';
import { InertiaLanguageProvider } from './contexts/InertiaLanguageProvider';

// Initialize Laravel Echo for real-time updates (optional - only if configured)
declare global {
    interface Window {
        Pusher: any;
        Echo: any;
    }
}

// Initialize Echo if Pusher/Reverb is configured
import('laravel-echo').then((EchoModule) => {
    import('pusher-js').then((PusherModule) => {
        const Echo = EchoModule.default;
        const Pusher = PusherModule.default;
        
        window.Pusher = Pusher;
        
        // Only initialize if environment variables are set
        // Prefer Pusher (cloud service - works on shared hosting) over Reverb (requires server access)
        // NOTE: Frontend only checks VITE_ prefixed variables, NOT BROADCAST_DRIVER
        // BROADCAST_DRIVER is only used by Laravel backend for broadcasting events
        const pusherKey = import.meta.env.VITE_PUSHER_APP_KEY?.trim();
        const reverbKey = import.meta.env.VITE_REVERB_APP_KEY?.trim();
        
        // Debug: Check which keys are available
        console.log('🔍 Frontend Broadcasting Configuration Check:', {
            hasPusherKey: !!pusherKey,
            hasReverbKey: !!reverbKey,
            pusherKeyValue: pusherKey || '❌ NOT SET - Add VITE_PUSHER_APP_KEY to .env',
            reverbKeyValue: reverbKey ? `${reverbKey.substring(0, 10)}...` : '❌ NOT SET',
            pusherKeyLength: pusherKey?.length || 0,
            reverbKeyLength: reverbKey?.length || 0,
            allEnvKeys: Object.keys(import.meta.env).filter(k => k.includes('PUSHER') || k.includes('REVERB')),
            willUse: pusherKey ? '✅ Pusher' : reverbKey ? '⚠️ Reverb (remove VITE_REVERB_APP_KEY to use Pusher)' : '❌ None (polling fallback)',
            note: 'Frontend uses VITE_ variables only. Backend uses BROADCAST_DRIVER.'
        });
        
        // IMPORTANT: If Pusher is configured, use it and ignore Reverb
        if (pusherKey && pusherKey.length > 0) {
            // Pusher - Cloud WebSocket service (works on shared hosting like Hostinger)
            console.log('Initializing Pusher...');
            window.Echo = new Echo({
                broadcaster: 'pusher',
                key: pusherKey,
                cluster: import.meta.env.VITE_PUSHER_APP_CLUSTER || 'mt1',
                forceTLS: true,
                authEndpoint: '/broadcasting/auth',
                auth: {
                    headers: {
                        'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
                    },
                },
            });
            console.log('✅ Pusher initialized successfully for real-time updates', {
                cluster: import.meta.env.VITE_PUSHER_APP_CLUSTER || 'mt1',
            });
        } else if (reverbKey && reverbKey.length > 0) {
            // Laravel Reverb - Laravel's own WebSocket server (FREE! - requires server access)
            console.warn('⚠️ Using Reverb (Pusher not configured). For shared hosting, use Pusher instead!');
            console.warn('⚠️ To use Pusher, add VITE_PUSHER_APP_KEY to your .env file and restart Vite!');
            
            const wsHost = import.meta.env.VITE_REVERB_HOST || window.location.hostname;
            const wsPort = parseInt(import.meta.env.VITE_REVERB_PORT || '8080', 10);
            
            // For localhost, always use ws:// (non-secure)
            const isLocalhost = wsHost === 'localhost' || wsHost === '127.0.0.1' || wsHost === '0.0.0.0';
            
            // Try to force ws:// connection by using a custom connection manager
            window.Echo = new Echo({
                broadcaster: 'reverb',
                key: reverbKey,
                wsHost: wsHost,
                wsPort: wsPort,
                wssPort: wsPort,
                forceTLS: false, // Always false for localhost
                enabledTransports: ['ws'], // Only use ws
                disableStats: true,
                authEndpoint: '/broadcasting/auth',
                auth: {
                    headers: {
                        'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
                    },
                },
            });
            console.log('✅ Laravel Reverb initialized', {
                host: wsHost,
                port: wsPort,
                forceTLS: false,
                transport: 'ws',
                url: `ws://${wsHost}:${wsPort}`,
                note: 'If you see wss:// errors, remove VITE_REVERB_APP_KEY from .env and use Pusher instead'
            });
        } else {
            console.warn('⚠️ No broadcasting service configured (Pusher or Reverb). Real-time features will use polling fallback.');
            console.warn('💡 To enable real-time: Add VITE_PUSHER_APP_KEY to .env (recommended for shared hosting)');
        }
    }).catch(() => {
        console.log('Pusher JS not available. Real-time features will use polling fallback.');
    });
}).catch(() => {
    console.log('Laravel Echo not available. Real-time features will use polling fallback.');
});

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

/**
 * `@routes` prints the route list for whoever first loaded the page, and visitors get public
 * route names only (config/ziggy.php). Signing in without a full reload would keep that short
 * list, so take each page's own list before the page renders.
 */
declare const Ziggy: { routes: Record<string, unknown> } | undefined; // global const printed by @routes

function syncRouteList(ziggy: unknown): void {
    const routes = (ziggy as { routes?: Record<string, unknown> } | undefined)?.routes;

    if (routes && typeof Ziggy !== 'undefined') {
        Ziggy.routes = routes;
    }
}

createInertiaApp({
    title: (title) => `${title} | ${appName}`,
    resolve: (name, page) => {
        syncRouteList(page?.props.ziggy);

        return resolvePageComponent(`./pages/${name}.tsx`, import.meta.glob('./pages/**/*.tsx'));
    },
    setup({ el, App, props }) {
        const root = createRoot(el);
        // Extract initial page props if available
        // The props parameter may contain the page data directly or nested
        const initialProps = (props as any).initialPage?.props || (props as any).page?.props || props;
        
        // Pass initial props to InertiaLanguageProvider
        // LanguageUpdater will be used inside layouts/pages that need it
        root.render(
            <InertiaLanguageProvider initialProps={initialProps}>
                <App {...props} />
            </InertiaLanguageProvider>
        );
    },
    progress: {
        color: '#4B5563',
    },
});

// This will set light / dark mode on load...
initializeTheme();
