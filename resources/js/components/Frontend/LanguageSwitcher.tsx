import React, { useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import type { Language } from '@/types';
import { getTranslation } from '@/utils/translation';
import { Typography } from '@/components/Frontend/Typography';
import { Globe, ChevronDown, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LanguageSwitcherProps {
    languages: Language[];
    currentLanguage: Language;
    translations?: Record<string, unknown>;
}

/** When DB omits emoji / native_name, still show flags and Sindhi in Arabic script. */
const FALLBACK_FLAG_EMOJI: Record<string, string> = {
    en: '🇬🇧',
    'en-us': '🇺🇸',
    'en-gb': '🇬🇧',
    sd: '🇵🇰',
    snd: '🇵🇰',
    ur: '🇵🇰',
    sindhi: '🇵🇰',
};

const FALLBACK_AUTONYM: Record<string, string> = {
    en: 'English',
    'en-us': 'English',
    'en-gb': 'English',
    sd: 'سنڌي',
    snd: 'سنڌي',
    ur: 'اردو',
    sindhi: 'سنڌي',
};

function languageCodeKeys(language: Language): string[] {
    const out: string[] = [];
    const code = language.code?.trim().toLowerCase();
    if (code) {
        out.push(code);
    }
    const locale = language.locale?.trim().toLowerCase();
    if (locale) {
        const base = locale.split(/[-_]/)[0];
        if (base && !out.includes(base)) {
            out.push(base);
        }
    }
    return out;
}

function fallbackFlagEmoji(language: Language): string | undefined {
    for (const key of languageCodeKeys(language)) {
        const emoji = FALLBACK_FLAG_EMOJI[key];
        if (emoji) return emoji;
    }
    return undefined;
}

function imageFlagSrc(flagIcon: string): string {
    if (flagIcon.startsWith('http') || flagIcon.startsWith('/')) {
        return flagIcon;
    }
    return `/storage/${flagIcon.replace(/^\/+/, '')}`;
}

function LanguageFlag({
    language,
    size = 'md',
    className,
}: {
    language: Language;
    size?: 'sm' | 'md';
    className?: string;
}) {
    const emoji = language.flag_emoji?.trim() || fallbackFlagEmoji(language);
    const icon = language.flag_icon;
    const box = size === 'sm' ? 'h-6 w-6 min-w-[1.5rem] text-base' : 'h-8 w-8 min-w-[2rem] text-lg';

    if (emoji) {
        return (
            <span className={cn('flex items-center justify-center leading-none', box, className)} role="img" aria-hidden>
                {emoji}
            </span>
        );
    }
    if (icon && /\.(png|jpe?g|gif|svg|webp)(\?.*)?$/i.test(icon)) {
        return (
            <img
                src={imageFlagSrc(icon)}
                alt=""
                className={cn('rounded-sm object-cover', size === 'sm' ? 'h-6 w-6' : 'h-8 w-8', className)}
            />
        );
    }
    if (icon && !icon.includes('/') && !icon.includes('.')) {
        return (
            <span className={cn('flex items-center justify-center leading-none', box, className)} role="img" aria-hidden>
                {icon}
            </span>
        );
    }
    return (
        <Globe className={cn(size === 'sm' ? 'h-5 w-5 min-w-[1.25rem]' : 'h-5 w-5 min-w-[1.25rem]', 'text-[#DAA520]/70', className)} />
    );
}

/** Label in the language itself (e.g. سنڌي), never forced uppercase (breaks Arabic script). */
function autonym(language: Language): string {
    const n = language.native_name?.trim();
    if (n) return n;
    for (const key of languageCodeKeys(language)) {
        const label = FALLBACK_AUTONYM[key];
        if (label) return label;
    }
    return language.name;
}

export default function LanguageSwitcher({
    languages,
    currentLanguage,
    translations,
}: LanguageSwitcherProps) {
    const isRtl = currentLanguage.is_rtl;
    const [isOpen, setIsOpen] = useState(false);

    const frontendLanguages = languages.filter((lang) => lang.is_frontend_active);

    const { switchLanguage } = useLanguage();

    const handleLanguageChange = async (languageCode: string) => {
        await switchLanguage(languageCode);
        setIsOpen(false);
    };

    if (frontendLanguages.length <= 1) {
        return null;
    }

    const triggerClass = cn(
        'group cursor-pointer inline-flex items-center justify-center gap-2.5 sm:gap-3 whitespace-nowrap rounded-lg text-sm font-black transition-all duration-500',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DAA520]',
        'h-11 px-4 sm:px-5 backdrop-blur-md shadow-xl text-white',
        isRtl ? 'flex-row-reverse' : '',
        isOpen
            ? 'bg-[#DAA520]/20 border border-[#DAA520]/50'
            : 'bg-white/5 border border-white/10 hover:bg-[#DAA520]/20 hover:border-[#DAA520]/50',
    );

    return (
        <div className="relative z-[60]">
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className={triggerClass}
                aria-expanded={isOpen}
                aria-haspopup="listbox"
                aria-label={getTranslation(translations, 'language.switch_language', 'Switch Language')}
            >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#DAA520]/20 bg-black/15">
                    <LanguageFlag language={currentLanguage} size="sm" />
                </span>

                <Typography
                    variant="span"
                    className="hidden max-w-[10rem] truncate sm:inline text-inherit font-inherit normal-case tracking-normal"
                    style={{ fontFamily: 'inherit' }}
                >
                    {autonym(currentLanguage)}
                </Typography>

                <ChevronDown
                    className={cn(
                        'h-4 w-4 shrink-0 cursor-pointer text-[#DAA520] transition-transform duration-500',
                        isOpen ? 'rotate-180' : '',
                    )}
                />
            </button>

            {isOpen && (
                <>
                    <div className="fixed inset-0 z-[100] cursor-default" onClick={() => setIsOpen(false)} aria-hidden />

                    <div
                        className={cn(
                            'header-dropdown-panel absolute top-full z-[110] mt-4 min-w-[240px] rounded-lg overflow-hidden py-2 text-[#F5F5DC] animate-in fade-in slide-in-from-top-4 duration-300',
                            isRtl ? 'left-0' : 'right-0',
                        )}
                        role="listbox"
                    >
                        <div className="mb-1 border-b border-[#DAA520]/15 px-4 py-2.5">
                            <Typography
                                variant="span"
                                className="text-[10px] font-black uppercase tracking-[0.2em] text-[#DAA520]"
                            >
                                {getTranslation(translations, 'language.switch_language', 'Select Language')}
                            </Typography>
                        </div>

                        {frontendLanguages.map((language) => {
                            const selected = currentLanguage.id === language.id;
                            return (
                                <button
                                    key={language.id}
                                    type="button"
                                    onClick={() => handleLanguageChange(language.code)}
                                    className={cn(
                                        'group/item relative flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-start text-sm transition-all duration-300',
                                        selected
                                            ? 'bg-[#DAA520]/12 font-bold text-[#F5F5DC]'
                                            : 'text-[#F5F5DC]/75 hover:bg-[#DAA520]/8 hover:text-[#F5F5DC]',
                                    )}
                                    style={{
                                        direction: language.is_rtl ? 'rtl' : 'ltr',
                                    }}
                                >
                                    {selected && (
                                        <div className="absolute start-0 top-0 bottom-0 w-1 rounded-e-full bg-[#DAA520] shadow-[0_0_12px_rgba(218,165,32,0.65)]" />
                                    )}

                                    <div
                                        className={cn(
                                            'flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#DAA520]/15 transition-transform duration-300',
                                            selected
                                                ? 'scale-105 bg-[#DAA520]/18'
                                                : 'bg-black/20 group-hover/item:scale-105 group-hover/item:bg-[#DAA520]/10',
                                        )}
                                    >
                                        <LanguageFlag language={language} size="sm" />
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <Typography variant="div" className="font-black leading-tight normal-case">
                                            {autonym(language)}
                                        </Typography>
                                        <Typography
                                            variant="div"
                                            className="mt-0.5 font-mono text-[10px] font-semibold normal-case tracking-wide opacity-50"
                                        >
                                            {language.locale || language.code}
                                        </Typography>
                                    </div>

                                    {selected && <Check className="h-4 w-4 shrink-0 text-[#DAA520]" />}
                                </button>
                            );
                        })}
                    </div>
                </>
            )}
        </div>
    );
}
