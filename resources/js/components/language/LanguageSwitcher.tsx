import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { Globe, ChevronDown, Check } from 'lucide-react';
import { type Language } from '@/types';

interface LanguageSwitcherProps {
  languages: Language[];
  currentLanguage?: Language;
  variant?: 'header' | 'sidebar' | 'inline' | 'compact';
  showLabels?: boolean;
  isAdmin?: boolean;
  onLanguageChange?: (language: Language) => void;
}

export default function LanguageSwitcher({
  languages,
  currentLanguage,
  variant = 'header',
  showLabels = true,
  isAdmin = false,
  onLanguageChange
}: LanguageSwitcherProps) {
  const [isLoading, setIsLoading] = useState(false);

  // Filter languages based on context (admin or frontend)
  // For admin: must be globally active AND admin active
  // For frontend: must be globally active AND frontend active
  const activeLanguages = languages.filter(lang => {
    if (!lang.is_active) return false; // First check global activation
    
    if (isAdmin) {
      return lang.is_admin_active; // Then check admin activation
    } else {
      return lang.is_frontend_active; // Then check frontend activation
    }
  });
  
  // Find appropriate default based on context
  // For admin: find admin default language (must also be globally active and admin active)
  // For frontend: find frontend default language (must also be globally active and frontend active)
  const defaultLanguage = isAdmin 
    ? languages.find(lang => lang.is_active && lang.is_admin_active && lang.is_admin_default)
    : languages.find(lang => lang.is_active && lang.is_frontend_active && lang.is_frontend_default);
    
  const current = currentLanguage || defaultLanguage || activeLanguages[0];

  const handleLanguageChange = async (language: Language) => {
    if (language.code === current?.code) return;

    setIsLoading(true);
    
    if (onLanguageChange) {
      onLanguageChange(language);
      setIsLoading(false);
    } else {
      // Make AJAX request to get JSON response
      try {
        const response = await fetch(`${window.location.pathname}?lang=${language.code}`, {
          method: 'GET',
          headers: {
            'X-Requested-With': 'XMLHttpRequest',
            'Accept': 'application/json',
            'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
          },
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success) {
            // Language switched successfully on backend, now reload to get fresh translations
            window.location.reload();
          }
        } else {
          console.error('Failed to switch language:', response.statusText);
          // Fallback to router.get if AJAX fails
          const url = new URL(window.location.href);
          url.searchParams.set('lang', language.code);
          router.get(url.toString(), {}, {
            preserveState: false,
            preserveScroll: true,
          });
        }
      } catch (error) {
        console.error('Language switch error:', error);
        // Ultimate fallback to router.get
        const url = new URL(window.location.href);
        url.searchParams.set('lang', language.code);
        router.get(url.toString(), {}, {
          preserveState: false,
          preserveScroll: true,
        });
      } finally {
        setIsLoading(false);
      }
    }
  };

  const renderLanguageDisplay = (language: Language, showCheckmark: boolean = false) => {
    const isSelected = language.code === current?.code;
    const flagDisplay = language.flag || language.flag_emoji || language.flag_display || '🌐';
    const displayMode = language.display_mode || 'flag_title';
    
    switch (displayMode) {
      case 'flag':
        return (
          <div className="flex items-center gap-2">
            <span className="text-lg">{flagDisplay}</span>
            {showCheckmark && isSelected && <Check className="h-4 w-4" />}
          </div>
        );
      
      case 'code':
        return (
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              {language.code.toUpperCase()}
            </Badge>
            {showCheckmark && isSelected && <Check className="h-4 w-4" />}
          </div>
        );
      
      case 'title':
        return (
          <div className="flex items-center gap-2">
            <span className="font-medium">{language.name}</span>
            {showCheckmark && isSelected && <Check className="h-4 w-4" />}
          </div>
        );
      
      case 'flag_code':
        return (
          <div className="flex items-center gap-2">
            <span className="text-lg">{flagDisplay}</span>
            <Badge variant="outline" className="text-xs">
              {language.code.toUpperCase()}
            </Badge>
            {showCheckmark && isSelected && <Check className="h-4 w-4" />}
          </div>
        );
      
      case 'flag_title':
        return (
          <div className="flex items-center gap-2">
            <span className="text-lg">{flagDisplay}</span>
            {showLabels && <span className="font-medium">{language.name}</span>}
            {showCheckmark && isSelected && <Check className="h-4 w-4" />}
          </div>
        );
      
      default:
        return (
          <div className="flex items-center gap-2">
            <span className="text-lg">{flagDisplay}</span>
            {showLabels && <span className="font-medium">{language.name}</span>}
            {showCheckmark && isSelected && <Check className="h-4 w-4" />}
          </div>
        );
    }
  };

  if (activeLanguages.length <= 1) {
    return null; // Don't show switcher if only one language
  }

  // Compact variant - just flags without dropdown
  if (variant === 'compact') {
    return (
      <div className="flex items-center gap-1 chat-en">
        {activeLanguages.map((language) => {
          const flagDisplay = language.flag || language.flag_emoji || language.flag_display || '🌐';
          return (
            <Button
              key={language.id}
              variant={language.code === current?.code ? 'default' : 'ghost'}
              size="sm"
              onClick={() => handleLanguageChange(language)}
              disabled={isLoading}
              className="h-8 w-8 p-0"
              title={language.name}
            >
              <span className="text-sm">{flagDisplay}</span>
            </Button>
          );
        })}
      </div>
    );
  }

  // Inline variant - show all languages as buttons
  if (variant === 'inline') {
    return (
      <div className="flex items-center gap-2 chat-en">
        {activeLanguages.map((language) => (
          <Button
            key={language.id}
            variant={language.code === current?.code ? 'default' : 'outline'}
            size="sm"
            onClick={() => handleLanguageChange(language)}
            disabled={isLoading}
            className="flex items-center gap-2"
          >
            {renderLanguageDisplay(language)}
          </Button>
        ))}
      </div>
    );
  }

  // Dropdown variants (header, sidebar)
  return (
    <div className="chat-en">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant={variant === 'sidebar' ? 'ghost' : 'outline'}
            size={variant === 'sidebar' ? 'sm' : 'default'}
            className={`
              flex items-center gap-2
              ${variant === 'sidebar' ? 'w-full justify-start' : ''}
              ${variant === 'header' ? 'border-0' : ''}
            `}
            disabled={isLoading}
          >
            {variant === 'sidebar' && <Globe className="h-4 w-4" />}
            {current && renderLanguageDisplay(current)}
            <ChevronDown className="h-4 w-4 opacity-50" />
          </Button>
        </DropdownMenuTrigger>
        
        <DropdownMenuContent 
          align={variant === 'header' ? 'end' : 'start'}
          className="w-56 chat-en"
        >
        {activeLanguages.map((language) => (
          <DropdownMenuItem
            key={language.id}
            onClick={() => handleLanguageChange(language)}
            className={`
              flex items-center justify-between cursor-pointer
              ${language.code === current?.code ? 'bg-accent' : ''}
            `}
          >
            <div className="flex items-center gap-3">
              {renderLanguageDisplay(language)}
              <div className="flex flex-col">
                <span className="text-sm font-medium">{language.name}</span>
                {(language.metadata?.native_name || language.native_name) && (
                  <span className="text-xs text-muted-foreground">
                    {language.metadata?.native_name || language.native_name}
                  </span>
                )}
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              {/* Show appropriate default badge based on context */}
              {isAdmin && language.is_admin_default && (
                <Badge variant="secondary" className="text-xs">
                  Admin Default
                </Badge>
              )}
              {!isAdmin && language.is_frontend_default && (
                <Badge variant="secondary" className="text-xs">
                  Frontend Default
                </Badge>
              )}
              {language.is_rtl && (
                <Badge variant="outline" className="text-xs">
                  RTL
                </Badge>
              )}
              {language.code === current?.code && (
                <Check className="h-4 w-4 text-primary" />
              )}
            </div>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
    </div>
  );
}
