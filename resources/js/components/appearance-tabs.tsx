import { Appearance, useAppearance } from '@/hooks/use-appearance';
import { cn } from '@/lib/utils';
import { LucideIcon, Monitor, Moon, Sun } from 'lucide-react';
import { ButtonHTMLAttributes, MouseEvent, useEffect, useRef, useState } from 'react';

interface AppearanceToggleTabProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'variant'> {
    variant?: 'tabs' | 'icon';
}

export default function AppearanceToggleTab({ className = '', variant = 'tabs', ...props }: AppearanceToggleTabProps) {
    const { appearance, updateAppearance } = useAppearance();
    const [isAnimating, setIsAnimating] = useState(false);
    const animationTimeoutRef = useRef<number | null>(null);

    const tabs: { value: Appearance; icon: LucideIcon; label: string }[] = [
        { value: 'light', icon: Sun, label: 'Light' },
        { value: 'dark', icon: Moon, label: 'Dark' },
        { value: 'system', icon: Monitor, label: 'System' },
    ];

    const currentTab = tabs.findIndex(tab => tab.value === appearance) || 0;

    // Enhanced cleanup function
    useEffect(() => {
        // Clean up any stuck overlays on mount
        const existingOverlays = document.querySelectorAll('.theme-transition-overlay');
        existingOverlays.forEach(overlay => overlay.remove());
        
        return () => {
            if (animationTimeoutRef.current) {
                clearTimeout(animationTimeoutRef.current);
            }
            // Clean up any remaining overlays on unmount
            const overlays = document.querySelectorAll('.theme-transition-overlay');
            overlays.forEach(overlay => overlay.remove());
        };
    }, []);

    // Get click coordinates for animation
    const getClickCoordinates = (event: MouseEvent<HTMLButtonElement>) => {
        const rect = event.currentTarget.getBoundingClientRect();
        return {
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
        };
    };

    // Improved animation trigger with better state management
    const triggerAnimation = (callback: () => void) => {
        if (isAnimating) {
            return; // Prevent overlapping animations
        }
        
        setIsAnimating(true);
        
        // Clear any existing timeout
        if (animationTimeoutRef.current) {
            clearTimeout(animationTimeoutRef.current);
        }
        
        // Execute callback immediately
        callback();
        
        // Set timeout with ref for cleanup - reduced duration for smoother feel
        animationTimeoutRef.current = setTimeout(() => {
            setIsAnimating(false);
            animationTimeoutRef.current = null;
            
            // Final cleanup of any remaining overlays
            const overlays = document.querySelectorAll('.theme-transition-overlay');
            overlays.forEach(overlay => overlay.remove());
        }, 500) as unknown as number; // Reduced from 750ms to 500ms
    };

    // Check if theme change would actually result in a visual change
    const wouldThemeChange = (newAppearance: Appearance): boolean => {
        const currentlyDark = document.documentElement.classList.contains('dark');
        const newWouldBeDark = newAppearance === 'dark' || (newAppearance === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
        return currentlyDark !== newWouldBeDark;
    };

    // Cycle through themes for icon variant
    const cycleTheme = (event: MouseEvent<HTMLButtonElement>) => {
        const coordinates = getClickCoordinates(event);
        const nextIndex = (currentTab + 1) % tabs.length;
        const nextTheme = tabs[nextIndex].value;
        
        if (wouldThemeChange(nextTheme)) {
            triggerAnimation(() => {
                updateAppearance(nextTheme, coordinates);
            });
        } else {
            // No visual change, just update state without animation
            updateAppearance(nextTheme);
        }
    };

    // Handle theme selection for tabs variant
    const handleThemeChange = (mode: Appearance, event: MouseEvent<HTMLButtonElement>) => {
        const coordinates = getClickCoordinates(event);
        
        if (wouldThemeChange(mode)) {
            triggerAnimation(() => {
                updateAppearance(mode, coordinates);
            });
        } else {
            // No visual change, just update state without animation
            updateAppearance(mode);
        }
    };

    if (variant === 'icon') {
        const Icon = tabs[currentTab].icon;
        return (
            <button
                onClick={cycleTheme}
                disabled={isAnimating}
                className={cn(
                    'flex items-center justify-center rounded-md h-9 w-9 p-0 transition-all duration-150 ease-out',
                    'text-neutral-500 hover:bg-neutral-200/60 hover:text-black dark:text-neutral-400 dark:hover:bg-neutral-800/60',
                    isAnimating ? 'scale-95 opacity-80' : 'hover:scale-105 active:scale-95',
                    isAnimating && 'animate-pulse',
                    className
                )}
                title={`Current: ${tabs[currentTab].label}. Click to cycle themes.`}
                {...props}
            >
                <Icon className={cn(
                    'h-4 w-4 transition-transform duration-150 ease-out',
                    isAnimating && 'scale-110'
                )} />
            </button>
        );
    }

    return (
        <div className={cn('inline-flex gap-1 rounded-lg bg-neutral-100 p-1 dark:bg-neutral-900 transition-colors duration-150', className)}>
            {tabs.map(({ value, icon: Icon, label }) => (
                <button
                    key={value}
                    onClick={(event) => handleThemeChange(value, event)}
                    disabled={isAnimating}
                    className={cn(
                        'flex items-center rounded-md px-3.5 py-1.5 transition-all duration-150 ease-out',
                        appearance === value
                            ? 'bg-white shadow-xs dark:bg-neutral-800 dark:text-neutral-100 scale-105'
                            : 'text-neutral-500 hover:bg-neutral-200/60 hover:text-black dark:text-neutral-400 dark:hover:bg-neutral-800/60',
                        !isAnimating && appearance !== value && 'hover:scale-105 active:scale-95',
                        isAnimating && 'opacity-80',
                        isAnimating && appearance === value && 'animate-pulse'
                    )}
                >
                    <Icon className={cn(
                        '-ml-1 h-4 w-4 transition-transform duration-150 ease-out',
                        isAnimating && 'scale-110'
                    )} />
                    <span className="ml-1.5 text-sm transition-colors duration-150 ease-out">{label}</span>
                </button>
            ))}
        </div>
    );
}
