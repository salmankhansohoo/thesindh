import { useCallback, useEffect, useLayoutEffect, useState } from 'react';

export type Appearance = 'light' | 'dark' | 'system';

interface ThemeTransitionOptions {
    x?: number;
    y?: number;
}

const prefersDark = () => {
    if (typeof window === 'undefined') {
        return false;
    }

    return window.matchMedia('(prefers-color-scheme: dark)').matches;
};

const setCookie = (name: string, value: string, days = 365) => {
    if (typeof document === 'undefined') {
        return;
    }

    const maxAge = days * 24 * 60 * 60;
    document.cookie = `${name}=${value};path=/;max-age=${maxAge};SameSite=Lax`;
};

// Public pages use a fixed light palette, so <html data-theme-lock="light"> keeps the dark class off.
const isLightLocked = () => document.documentElement.dataset.themeLock === 'light';

const resolveIsDark = (appearance: Appearance) =>
    !isLightLocked() && (appearance === 'dark' || (appearance === 'system' && prefersDark()));

const savedAppearance = () => (localStorage.getItem('appearance') as Appearance | null) || 'system';

const applyTheme = (appearance: Appearance, options?: ThemeTransitionOptions) => {
    const isDark = resolveIsDark(appearance);
    const currentlyDark = document.documentElement.classList.contains('dark');
    
    // Check if there's actually a theme change
    const isThemeChanging = currentlyDark !== isDark;

    // Create animated transition if coordinates are provided and theme is actually changing
    if (options?.x !== undefined && options?.y !== undefined && isThemeChanging) {
        createThemeTransitionOverlay(options.x, options.y, isDark);
    } else {
        // Fallback to simple transition or direct change if no animation needed
        if (isThemeChanging) {
            document.documentElement.classList.add('theme-transition');
            document.documentElement.classList.toggle('dark', isDark);
            setTimeout(() => {
                document.documentElement.classList.remove('theme-transition');
            }, 200);
        } else {
            // No change needed, just ensure the correct class is set
            document.documentElement.classList.toggle('dark', isDark);
        }
    }
};

const createThemeTransitionOverlay = (x: number, y: number, isDark: boolean) => {
    // Don't animate if page is not visible (tab switching can cause issues)
    if (typeof document !== 'undefined' && document.hidden) {
        document.documentElement.classList.toggle('dark', isDark);
        return;
    }
    
    // Remove any existing overlays to prevent conflicts
    const existingOverlays = document.querySelectorAll('.theme-transition-overlay');
    existingOverlays.forEach(overlay => overlay.remove());

    // Create overlay element
    const overlay = document.createElement('div');
    overlay.className = 'theme-transition-overlay';
    
    // Calculate the radius needed to cover the entire screen with some padding
    const maxRadius = Math.sqrt(
        Math.pow(Math.max(x, window.innerWidth - x), 2) + 
        Math.pow(Math.max(y, window.innerHeight - y), 2)
    ) * 1.2; // Add 20% padding for smoother coverage
    
    // Determine colors for better contrast
    const overlayColor = isDark ? 'hsl(0, 0%, 9%)' : 'hsl(0, 0%, 98%)';
    
    // Set initial styles with improved transitions - reduced duration for smoother feel
    overlay.style.cssText = `
        position: fixed;
        top: ${y}px;
        left: ${x}px;
        width: 0;
        height: 0;
        border-radius: 50%;
        background-color: ${overlayColor};
        z-index: 10000;
        pointer-events: none;
        transform: translate(-50%, -50%);
        opacity: 0;
        mix-blend-mode: normal;
        transition: all 0.5s cubic-bezier(0.4, 0, 0.2, 1);
        will-change: width, height, opacity, transform;
    `;
    
    document.body.appendChild(overlay);
    
    // Force reflow for smooth animation start
    void overlay.offsetHeight;
    
    // Store timeout IDs for cleanup
    const timeouts: ReturnType<typeof setTimeout>[] = [];
    
    // Enhanced cleanup function to ensure proper cleanup
    const cleanup = () => {
        timeouts.forEach(id => clearTimeout(id));
        if (overlay.parentNode) {
            overlay.remove();
        }
        // Also clean up any other overlays that might be stuck
        const stuckOverlays = document.querySelectorAll('.theme-transition-overlay');
        stuckOverlays.forEach(overlay => overlay.remove());
    };
    
    // Handle errors gracefully
    try {
        // Start main animation with immediate opacity
        timeouts.push(setTimeout(() => {
            if (overlay.parentNode) {
                overlay.style.opacity = '0.9';
            }
        }, 10));
        
        // Expand the overlay
        timeouts.push(setTimeout(() => {
            if (overlay.parentNode) {
                overlay.style.width = `${maxRadius * 2}px`;
                overlay.style.height = `${maxRadius * 2}px`;
            }
        }, 50));
        
        // Apply theme change at optimal timing for smoothness
        timeouts.push(setTimeout(() => {
            document.documentElement.classList.toggle('dark', isDark);
        }, 200)); // Earlier timing for more seamless transition
        
        // Begin fade-out for smoother completion
        timeouts.push(setTimeout(() => {
            if (overlay.parentNode) {
                overlay.style.opacity = '0';
                overlay.style.transform = 'translate(-50%, -50%) scale(1.05)';
            }
        }, 400));
        
        // Remove overlay after animation completes
        timeouts.push(setTimeout(() => {
            cleanup();
        }, 500));
        
        // Fallback cleanup in case something goes wrong
        timeouts.push(setTimeout(() => {
            cleanup();
        }, 800));
        
    } catch (error) {
        console.warn('Theme transition animation error:', error);
        cleanup();
    }
};

const mediaQuery = () => {
    if (typeof window === 'undefined') {
        return null;
    }

    return window.matchMedia('(prefers-color-scheme: dark)');
};

const handleSystemThemeChange = () => {
    const currentAppearance = localStorage.getItem('appearance') as Appearance;
    applyTheme(currentAppearance || 'system');
};

// Utility function to clean up any stuck animations
export function cleanupThemeAnimation() {
    const overlays = document.querySelectorAll('.theme-transition-overlay');
    overlays.forEach(overlay => overlay.remove());
}

export function initializeTheme() {
    const savedAppearance = (localStorage.getItem('appearance') as Appearance) || 'system';

    applyTheme(savedAppearance);

    // Add the event listener for system theme changes...
    mediaQuery()?.addEventListener('change', handleSystemThemeChange);
}

/**
 * Keeps the page in the light palette while the calling component is mounted, whatever the
 * visitor's appearance setting is. Runs before paint so Inertia visits between admin and
 * public pages never flash the wrong theme.
 */
export function useLightThemeLock() {
    useLayoutEffect(() => {
        const root = document.documentElement;
        root.dataset.themeLock = 'light';
        root.classList.remove('dark');

        return () => {
            delete root.dataset.themeLock;
            root.classList.toggle('dark', resolveIsDark(savedAppearance()));
        };
    }, []);
}

export function useAppearance() {
    const [appearance, setAppearance] = useState<Appearance>('system');

    const updateAppearance = useCallback((mode: Appearance, options?: ThemeTransitionOptions) => {
        setAppearance(mode);

        // Store in localStorage for client-side persistence...
        localStorage.setItem('appearance', mode);

        // Store in cookie for SSR...
        setCookie('appearance', mode);

        applyTheme(mode, options);
    }, []);

    useEffect(() => {
        const savedAppearance = localStorage.getItem('appearance') as Appearance | null;
        updateAppearance(savedAppearance || 'system');

        return () => mediaQuery()?.removeEventListener('change', handleSystemThemeChange);
    }, [updateAppearance]);

    return { appearance, updateAppearance } as const;
}
