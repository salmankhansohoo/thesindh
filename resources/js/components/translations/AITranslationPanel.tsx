import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from '@inertiajs/react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Bot, Zap, CheckCircle2, AlertCircle, Loader2, Settings2 } from 'lucide-react';

interface Provider {
    key: string;
    name: string;
    model: string;
    available: boolean;
}

interface Language {
    id: number;
    code: string;
    name: string;
    is_default?: boolean;
    is_rtl?: boolean;
    flag?: string;
    flag_emoji?: string;
}

interface ContentTypeOption {
    key: string;
    label: string;
    fields: string[];
    api_id: string;
}

interface Props {
    languages: Language[];
    onTranslationComplete?: () => void;
}

const STATIC_TYPES = [
    { key: 'content_types', label: 'Content Types (metadata)', fields: ['name', 'description'] },
    { key: 'categories',    label: 'Categories',               fields: ['name', 'description'] },
    { key: 'tags',          label: 'Tags',                     fields: ['name', 'description'] },
];

const PROVIDER_COLORS: Record<string, string> = {
    gemini:         'bg-blue-100 text-blue-800 border-blue-200',
    openai:         'bg-green-100 text-green-800 border-green-200',
    anthropic:      'bg-purple-100 text-purple-800 border-purple-200',
    deepl:          'bg-indigo-100 text-indigo-800 border-indigo-200',
    azure:          'bg-cyan-100 text-cyan-800 border-cyan-200',
    libretranslate: 'bg-orange-100 text-orange-800 border-orange-200',
    mymemory:       'bg-teal-100 text-teal-800 border-teal-200',
};

export default function AITranslationPanel({ languages, onTranslationComplete }: Props) {
    const [providers, setProviders] = useState<Provider[]>([]);
    const [activeProvider, setActiveProvider] = useState<string>('');
    const [selectedLanguage, setSelectedLanguage] = useState<string>('');
    const [selectedModelType, setSelectedModelType] = useState<string>('categories');
    const [skipExisting, setSkipExisting] = useState(true);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
    const [contentTypes, setContentTypes] = useState<ContentTypeOption[]>([]);

    useEffect(() => {
        axios.get(route('admin.ai-translations.providers')).then(({ data }) => {
            setProviders(data.providers);
            if (data.providers.length > 0) {
                setActiveProvider(data.active_provider || data.providers[0]?.key || '');
            }
        });

        axios.get(route('admin.ai-translations.content-type-list')).then(({ data }) => {
            setContentTypes(data.content_types ?? []);
            // Default to first content type if available
            if (data.content_types?.length > 0) {
                setSelectedModelType(data.content_types[0].key);
            }
        });

        const nonDefault = languages.find(l => !l.is_default);
        if (nonDefault) setSelectedLanguage(nonDefault.code);
    }, [languages]);

    // Get label for the selected model type across both dynamic and static options
    const getSelectedLabel = () => {
        const dynType = contentTypes.find(t => t.key === selectedModelType);
        if (dynType) return dynType.label;
        const staticType = STATIC_TYPES.find(t => t.key === selectedModelType);
        return staticType?.label ?? selectedModelType;
    };

    const handleTranslateAll = async () => {
        if (!selectedLanguage || !activeProvider) return;
        setLoading(true);
        setResult(null);
        try {
            const { data } = await axios.post(route('admin.ai-translations.translate-all'), {
                model_type:      selectedModelType,
                target_language: selectedLanguage,
                provider:        activeProvider,
                skip_existing:   skipExisting,
            });
            setResult({ message: data.message, type: 'success' });
            onTranslationComplete?.();
        } catch (err: any) {
            const msg = err.response?.data?.message ?? err.response?.data?.error ?? 'Translation failed. Check provider configuration in Settings.';
            setResult({ message: msg, type: 'error' });
        } finally {
            setLoading(false);
        }
    };

    const currentProvider = providers.find(p => p.key === activeProvider);

    return (
        <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
            <CardHeader>
                <div className="flex items-center justify-between flex-wrap gap-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <Bot className="h-5 w-5 text-primary" />
                        AI Translation Engine
                    </CardTitle>
                    <Link href={route('admin.settings.ai-providers')}>
                        <Button variant="outline" size="sm" className="rounded-full">
                            <Settings2 className="h-4 w-4 mr-1.5" />Manage Providers
                        </Button>
                    </Link>
                </div>
            </CardHeader>

            <CardContent className="space-y-6">
                {providers.length === 0 ? (
                    <div className="text-center py-8 space-y-3">
                        <AlertCircle className="h-10 w-10 text-amber-500 mx-auto" />
                        <p className="text-sm font-semibold">No AI providers enabled</p>
                        <p className="text-xs text-muted-foreground">Enable providers in Settings → AI Translation Providers</p>
                        <Link href={route('admin.settings.ai-providers')}>
                            <Button size="sm" className="rounded-full mt-2">
                                <Settings2 className="h-4 w-4 mr-1.5" />Configure Providers
                            </Button>
                        </Link>
                    </div>
                ) : (
                    <>
                        {/* Provider selector */}
                        <div className="space-y-2">
                            <label className="text-sm font-semibold">AI Provider</label>
                            <div className="flex flex-wrap gap-2">
                                {providers.map(p => (
                                    <button
                                        key={p.key}
                                        onClick={() => setActiveProvider(p.key)}
                                        className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium border transition-all
                                            ${activeProvider === p.key
                                                ? `${PROVIDER_COLORS[p.key] ?? 'bg-primary/10 text-primary border-primary/30'} shadow-md ring-2 ring-primary/20`
                                                : 'bg-background border-border hover:bg-muted/50'
                                            }
                                            ${!p.available ? 'opacity-60' : ''}
                                        `}
                                    >
                                        {p.available
                                            ? <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />
                                            : <AlertCircle className="h-3.5 w-3.5 text-amber-500" />
                                        }
                                        {p.name}
                                        {activeProvider === p.key && p.model && (
                                            <span className="text-[10px] opacity-70 ml-0.5">{p.model}</span>
                                        )}
                                    </button>
                                ))}
                            </div>
                            {currentProvider && !currentProvider.available && (
                                <p className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1">
                                    <AlertCircle className="h-3 w-3" />
                                    API key not set for {currentProvider.name}.
                                    <Link href={route('admin.settings.ai-providers')} className="underline">Configure →</Link>
                                </p>
                            )}
                        </div>

                        {/* Translation controls */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div>
                                <label className="text-sm font-semibold mb-1 block">Content Type</label>
                                <select
                                    value={selectedModelType}
                                    onChange={e => setSelectedModelType(e.target.value)}
                                    className="w-full text-sm border rounded-lg px-3 py-2 bg-background"
                                >
                                    {contentTypes.length > 0 && (
                                        <optgroup label="Content Manager">
                                            {contentTypes.map(m => (
                                                <option key={m.key} value={m.key}>
                                                    {m.label}{m.fields.length > 0 ? ` (${m.fields.join(', ')})` : ''}
                                                </option>
                                            ))}
                                        </optgroup>
                                    )}
                                    <optgroup label="Other">
                                        {STATIC_TYPES.map(m => (
                                            <option key={m.key} value={m.key}>
                                                {m.label}
                                            </option>
                                        ))}
                                    </optgroup>
                                </select>
                            </div>
                            <div>
                                <label className="text-sm font-semibold mb-1 block">Target Language</label>
                                <select
                                    value={selectedLanguage}
                                    onChange={e => setSelectedLanguage(e.target.value)}
                                    className="w-full text-sm border rounded-lg px-3 py-2 bg-background"
                                >
                                    {languages.map(l => (
                                        <option key={l.code} value={l.code}>
                                            {l.flag ?? l.flag_emoji ?? ''} {l.name} {l.is_default ? '(default)' : ''}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="flex items-end">
                                <label className="flex items-center gap-2 text-sm cursor-pointer pb-2">
                                    <input
                                        type="checkbox"
                                        checked={skipExisting}
                                        onChange={e => setSkipExisting(e.target.checked)}
                                        className="rounded"
                                    />
                                    Skip already translated
                                </label>
                            </div>
                        </div>

                        {/* Result message */}
                        {result && (
                            <motion.div
                                initial={{ opacity: 0, y: -8 }}
                                animate={{ opacity: 1, y: 0 }}
                                className={`flex items-start gap-2 rounded-xl p-3 text-sm ${
                                    result.type === 'success'
                                        ? 'bg-green-50 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                                        : 'bg-red-50 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                                }`}
                            >
                                {result.type === 'success'
                                    ? <CheckCircle2 className="h-4 w-4 mt-0.5 flex-shrink-0" />
                                    : <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />}
                                {result.message}
                            </motion.div>
                        )}

                        {/* Action button */}
                        <div className="flex items-center gap-3 flex-wrap">
                            <Button
                                onClick={handleTranslateAll}
                                disabled={loading || !selectedLanguage || !activeProvider}
                                className="rounded-full px-6 font-semibold shadow-lg"
                            >
                                {loading
                                    ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Translating...</>
                                    : <><Zap className="h-4 w-4 mr-2" />Translate All {getSelectedLabel()}</>
                                }
                            </Button>
                            {loading && (
                                <p className="text-xs text-muted-foreground animate-pulse">
                                    AI is processing. Activity log updates in real-time below...
                                </p>
                            )}
                        </div>
                    </>
                )}
            </CardContent>
        </Card>
    );
}

