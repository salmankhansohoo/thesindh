import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { useLanguage } from '@/contexts/LanguageContext';
import type { Language } from '@/types';
import { getTranslation } from '@/utils/translation';

interface LanguageSwitcherProps {
    languages: Language[];
    currentLanguage: Language;
    translations?: Record<string, unknown>;
}

export default function LanguageSwitcher({
    languages,
    currentLanguage,
    translations
}: LanguageSwitcherProps) {
    const [isOpen, setIsOpen] = useState(false);

    // Filter only frontend active languages
    const frontendLanguages = languages.filter(lang => lang.is_frontend_active);

    const { switchLanguage } = useLanguage();

    const handleLanguageChange = async (languageCode: string) => {
        await switchLanguage(languageCode);
        setIsOpen(false);
    };

    if (frontendLanguages.length <= 1) {
        return null; // Don't show switcher if only one language available
    }

    return (
        <div className="relative chat-en">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="inline-flex items-center gap-2 rounded-sm border border-[#19140035] px-3 py-1.5 text-sm leading-normal text-[#1b1b18] hover:border-[#1915014a] dark:border-[#3E3E3A] dark:text-[#EDEDEC] dark:hover:border-[#62605b]"
                aria-label={getTranslation(translations, 'language.switch_language', 'Switch Language')}
            >
                {/* Flag display */}
                {currentLanguage.flag_emoji && (
                    <span className="text-base">{currentLanguage.flag_emoji}</span>
                )}

                {/* Language name */}
                <span>
                    {currentLanguage.native_name || currentLanguage.name}
                </span>

                {/* Direction indicator */}
                {currentLanguage.is_rtl && (
                    <span className="text-xs opacity-60">RTL</span>
                )}

                {/* Dropdown arrow */}
                <svg
                    className={`h-4 w-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </button>

            {/* Dropdown menu */}
            {isOpen && (
                <>
                    {/* Backdrop */}
                    <div
                        className="fixed inset-0 z-10"
                        onClick={() => setIsOpen(false)}
                    />

                    {/* Menu */}
                    <div className="absolute right-0 top-full z-20 mt-1 min-w-[200px] rounded-md border border-[#19140035] bg-white shadow-lg dark:border-[#3E3E3A] dark:bg-[#161615] chat-en">
                        <div className="py-1">
                            {frontendLanguages.map((language) => (
                                <button
                                    key={language.id}
                                    onClick={() => handleLanguageChange(language.code)}
                                    className={`w-full px-4 py-2 text-left text-sm hover:bg-gray-50 dark:hover:bg-[#2a2a28] ${currentLanguage.id === language.id
                                        ? 'bg-gray-50 dark:bg-[#2a2a28]'
                                        : ''
                                        }`}
                                    style={{
                                        direction: language.is_rtl ? 'rtl' : 'ltr',
                                        textAlign: language.is_rtl ? 'right' : 'left'
                                    }}
                                >
                                    <div className="flex items-center gap-2">
                                        {/* Flag */}
                                        {language.flag_emoji && (
                                            <span className="text-base">{language.flag_emoji}</span>
                                        )}

                                        {/* Language info */}
                                        <div className="flex-1">
                                            <div className="font-medium">
                                                {language.native_name || language.name}
                                            </div>
                                            {language.native_name && language.native_name !== language.name && (
                                                <div className="text-xs text-gray-500 dark:text-gray-400">
                                                    {language.name}
                                                </div>
                                            )}
                                        </div>

                                        {/* Status indicators */}
                                        <div className="flex items-center gap-1">
                                            {currentLanguage.id === language.id && (
                                                <span className="text-green-500">
                                                    <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                                                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                                    </svg>
                                                </span>
                                            )}
                                            {language.is_frontend_default && (
                                                <span className="text-xs px-1.5 py-0.5 bg-blue-100 text-blue-800 rounded dark:bg-blue-900 dark:text-blue-200">
                                                    {getTranslation(translations, 'language.default_language', 'Default')}
                                                </span>
                                            )}
                                            {language.is_rtl && (
                                                <span className="text-xs px-1.5 py-0.5 bg-gray-100 text-gray-800 rounded dark:bg-gray-700 dark:text-gray-200">
                                                    RTL
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </button>
                            ))}
                        </div>

                        {/* Footer info */}
                        {/* <div className="border-t border-[#19140035] px-4 py-2 dark:border-[#3E3E3A]">
                            <div className="text-xs text-gray-500 dark:text-gray-400">
                                {getTranslation(translations, 'language.available_languages', 'Available Languages')}: {frontendLanguages.length}
                            </div>
                        </div> */}
                    </div>
                </>
            )}
        </div>
    );
}
