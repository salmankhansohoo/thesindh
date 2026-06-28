import React, { useState } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    CheckCircle2, AlertCircle, Eye, EyeOff, ExternalLink,
    Trash2, Save, ChevronDown, ChevronUp, Star, Gift, RefreshCw,
} from 'lucide-react';

export interface Provider {
    key: string;
    name: string;
    description: string;
    api_key_url: string | null;
    is_free: boolean;
    has_free_tier: boolean;
    models: string[];
    model?: string;
    default_model: string | null;
    base_url: string | null;
    is_enabled: boolean;
    is_custom?: boolean;
    api_key_set: boolean;
    extra: Record<string, any>;
}

export const PROVIDER_COLORS: Record<string, string> = {
    gemini:         'from-blue-500/20 to-blue-600/10 border-blue-200 dark:border-blue-800',
    openai:         'from-green-500/20 to-green-600/10 border-green-200 dark:border-green-800',
    anthropic:      'from-purple-500/20 to-purple-600/10 border-purple-200 dark:border-purple-800',
    deepl:          'from-indigo-500/20 to-indigo-600/10 border-indigo-200 dark:border-indigo-800',
    azure:          'from-cyan-500/20 to-cyan-600/10 border-cyan-200 dark:border-cyan-800',
    libretranslate: 'from-orange-500/20 to-orange-600/10 border-orange-200 dark:border-orange-800',
    mymemory:       'from-teal-500/20 to-teal-600/10 border-teal-200 dark:border-teal-800',
};

export const BADGE_COLORS: Record<string, string> = {
    gemini:         'bg-blue-100 text-blue-800',
    openai:         'bg-green-100 text-green-800',
    anthropic:      'bg-purple-100 text-purple-800',
    deepl:          'bg-indigo-100 text-indigo-800',
    azure:          'bg-cyan-100 text-cyan-800',
    libretranslate: 'bg-orange-100 text-orange-800',
    mymemory:       'bg-teal-100 text-teal-800',
};

export interface ProviderCardProps {
    p: Provider;
    isExpanded: boolean;
    isSaving: boolean;
    isSaved: boolean;
    error: string;
    currentEnabled: boolean;
    apiKeyVisible: boolean;
    localKey: string;
    localModel: string;
    localBaseUrl: string;
    localExtra: Record<string, any>;
    onToggleEnabled: () => void;
    onToggleExpanded: () => void;
    onToggleApiKeyVisible: () => void;
    onKeyChange: (value: string) => void;
    onModelChange: (value: string) => void;
    onBaseUrlChange: (value: string) => void;
    onExtraChange: (field: string, value: any) => void;
    onSave: () => void;
    onDelete?: () => void;
}

// Providers whose model list can be fetched live from their API
const LIVE_MODEL_PROVIDERS = ['gemini', 'openai', 'anthropic'];

export function ProviderCard({
    p, isExpanded, isSaving, isSaved, error, currentEnabled,
    apiKeyVisible, localKey, localModel, localBaseUrl, localExtra,
    onToggleEnabled, onToggleExpanded, onToggleApiKeyVisible,
    onKeyChange, onModelChange, onBaseUrlChange, onExtraChange,
    onSave, onDelete,
}: ProviderCardProps) {
    const colorClass = PROVIDER_COLORS[p.key] ?? 'from-gray-500/20 to-gray-600/10 border-gray-200';
    const badgeClass = BADGE_COLORS[p.key] ?? 'bg-gray-100 text-gray-800';

    const [liveModels, setLiveModels] = useState<string[] | null>(null);
    const [fetchingModels, setFetchingModels] = useState(false);
    const [fetchError, setFetchError] = useState('');

    const handleFetchModels = async () => {
        setFetchingModels(true);
        setFetchError('');
        try {
            const { data } = await axios.get(route('admin.settings.ai-providers.fetch-models', { key: p.key }));
            setLiveModels(data.models ?? []);
            // Auto-select the currently saved model if it exists in fresh list, else first
            if (data.models?.length && !data.models.includes(localModel)) {
                onModelChange(data.models[0]);
            }
        } catch (err: any) {
            setFetchError(err.response?.data?.error ?? 'Failed to fetch models');
        } finally {
            setFetchingModels(false);
        }
    };

    // Displayed models: live list (if fetched) takes priority over catalog
    const displayModels = liveModels ?? p.models;

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`rounded-2xl border bg-gradient-to-br ${colorClass} overflow-hidden shadow-sm`}
        >
            {/* Header row */}
            <div className="flex items-center justify-between p-5">
                <div className="flex items-center gap-4 flex-1 min-w-0">
                    <div className={`px-3 py-1.5 rounded-full text-xs font-bold ${badgeClass}`}>
                        {p.key.toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold text-base">{p.name}</h3>
                            {p.is_free && (
                                <Badge className="rounded-full bg-teal-100 text-teal-800 border-0 text-[10px]">
                                    <Gift className="h-2.5 w-2.5 mr-1" />Free
                                </Badge>
                            )}
                            {!p.is_free && p.has_free_tier && (
                                <Badge className="rounded-full bg-yellow-100 text-yellow-800 border-0 text-[10px]">
                                    <Star className="h-2.5 w-2.5 mr-1" />Free tier
                                </Badge>
                            )}
                            {p.is_custom && (
                                <Badge className="rounded-full bg-gray-100 text-gray-700 border-0 text-[10px]">Custom</Badge>
                            )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">{p.description}</p>
                    </div>
                </div>

                <div className="flex items-center gap-3 flex-shrink-0 ml-4">
                    {/* API key status */}
                    {p.api_key_set
                        ? <span className="flex items-center gap-1 text-xs text-green-700"><CheckCircle2 className="h-3.5 w-3.5" />Key set</span>
                        : p.is_free
                            ? <span className="flex items-center gap-1 text-xs text-teal-700"><CheckCircle2 className="h-3.5 w-3.5" />No key needed</span>
                            : <span className="flex items-center gap-1 text-xs text-amber-600"><AlertCircle className="h-3.5 w-3.5" />No key</span>
                    }

                    {/* Enabled toggle */}
                    <button
                        onClick={onToggleEnabled}
                        className={`relative inline-flex h-6 w-11 rounded-full transition-colors ${currentEnabled ? 'bg-primary' : 'bg-gray-300 dark:bg-gray-600'}`}
                    >
                        <span className={`inline-block h-5 w-5 mt-0.5 rounded-full bg-white shadow transition-transform ${currentEnabled ? 'translate-x-5' : 'translate-x-0.5'}`} />
                    </button>

                    {/* Expand */}
                    <button
                        onClick={onToggleExpanded}
                        className="p-1.5 rounded-full hover:bg-black/5 transition-colors"
                    >
                        {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </button>
                </div>
            </div>

            {/* Expanded config */}
            <AnimatePresence initial={false}>
                {isExpanded && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                    >
                        <div className="px-5 pb-5 space-y-4 border-t border-black/5 pt-4">
                            {/* API Key field */}
                            {!p.is_free && (
                                <div>
                                    <div className="flex items-center justify-between mb-1.5">
                                        <label className="text-xs font-semibold">API Key</label>
                                        {p.api_key_url && (
                                            <a
                                                href={p.api_key_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="flex items-center gap-1 text-xs text-primary hover:underline"
                                            >
                                                <ExternalLink className="h-3 w-3" />
                                                Get API Key →
                                            </a>
                                        )}
                                    </div>
                                    <div className="relative">
                                        <input
                                            type={apiKeyVisible ? 'text' : 'password'}
                                            value={localKey}
                                            onChange={e => onKeyChange(e.target.value)}
                                            placeholder={p.api_key_set ? '•••••• (set — enter new to replace)' : 'Paste your API key here'}
                                            className="w-full text-sm border rounded-lg px-3 py-2 pr-10 bg-background"
                                        />
                                        <button
                                            type="button"
                                            onClick={onToggleApiKeyVisible}
                                            className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
                                        >
                                            {apiKeyVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* Model selector */}
                            {(displayModels && displayModels.length > 0) && (
                                <div>
                                    <div className="flex items-center justify-between mb-1.5">
                                        <label className="text-xs font-semibold">Model</label>
                                        {LIVE_MODEL_PROVIDERS.includes(p.key) && (
                                            <button
                                                type="button"
                                                onClick={handleFetchModels}
                                                disabled={fetchingModels || !p.api_key_set}
                                                title={p.api_key_set ? 'Fetch latest models from API' : 'Set an API key first'}
                                                className="flex items-center gap-1 text-xs text-primary hover:underline disabled:opacity-40 disabled:cursor-not-allowed"
                                            >
                                                <RefreshCw className={`h-3 w-3 ${fetchingModels ? 'animate-spin' : ''}`} />
                                                {fetchingModels ? 'Fetching...' : liveModels ? 'Refresh models' : 'Fetch from API'}
                                            </button>
                                        )}
                                    </div>
                                    <select
                                        value={localModel || p.model || p.default_model || ''}
                                        onChange={e => onModelChange(e.target.value)}
                                        className="w-full sm:w-64 text-sm border rounded-lg px-3 py-2 bg-background"
                                    >
                                        {displayModels.map(m => (
                                            <option key={m} value={m}>{m}</option>
                                        ))}
                                    </select>
                                    {fetchError && <p className="text-xs text-red-600 mt-1">{fetchError}</p>}
                                    {liveModels && (
                                        <p className="text-xs text-muted-foreground mt-1">
                                            Live from API &mdash; {liveModels.length} models available
                                        </p>
                                    )}
                                </div>
                            )}

                            {/* For providers without a static model list, show fetch button if supported */}
                            {(!displayModels || displayModels.length === 0) && LIVE_MODEL_PROVIDERS.includes(p.key) && (
                                <div>
                                    <div className="flex items-center justify-between mb-1.5">
                                        <label className="text-xs font-semibold">Model</label>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {liveModels === null ? (
                                            <button
                                                type="button"
                                                onClick={handleFetchModels}
                                                disabled={fetchingModels || !p.api_key_set}
                                                className="flex items-center gap-1.5 text-xs text-primary hover:underline disabled:opacity-40"
                                            >
                                                <RefreshCw className={`h-3 w-3 ${fetchingModels ? 'animate-spin' : ''}`} />
                                                {fetchingModels ? 'Fetching...' : 'Fetch models from API'}
                                            </button>
                                        ) : (
                                            <select
                                                value={localModel || ''}
                                                onChange={e => onModelChange(e.target.value)}
                                                className="w-full sm:w-64 text-sm border rounded-lg px-3 py-2 bg-background"
                                            >
                                                {liveModels.map(m => (
                                                    <option key={m} value={m}>{m}</option>
                                                ))}
                                            </select>
                                        )}
                                    </div>
                                    {fetchError && <p className="text-xs text-red-600 mt-1">{fetchError}</p>}
                                </div>
                            )}

                            {/* Base URL override */}
                            {(p.is_custom || p.key === 'libretranslate') && (
                                <div>
                                    <label className="text-xs font-semibold mb-1.5 block">Base URL</label>
                                    <input
                                        type="url"
                                        value={localBaseUrl || p.base_url || ''}
                                        onChange={e => onBaseUrlChange(e.target.value)}
                                        placeholder="https://your-api-url.com"
                                        className="w-full text-sm border rounded-lg px-3 py-2 bg-background"
                                    />
                                </div>
                            )}

                            {/* Azure region */}
                            {p.key === 'azure' && (
                                <div>
                                    <label className="text-xs font-semibold mb-1.5 block">Region</label>
                                    <input
                                        type="text"
                                        value={localExtra?.region ?? p.extra?.region ?? 'eastus'}
                                        onChange={e => onExtraChange('region', e.target.value)}
                                        placeholder="eastus"
                                        className="w-full sm:w-64 text-sm border rounded-lg px-3 py-2 bg-background"
                                    />
                                </div>
                            )}

                            {/* DeepL free tier toggle */}
                            {p.key === 'deepl' && (
                                <label className="flex items-center gap-2 text-sm cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={localExtra?.free_tier ?? p.extra?.free_tier ?? false}
                                        onChange={e => onExtraChange('free_tier', e.target.checked)}
                                        className="rounded"
                                    />
                                    Use DeepL Free API endpoint
                                </label>
                            )}

                            {/* Error */}
                            {error && <p className="text-xs text-red-600">{error}</p>}

                            {/* Action buttons */}
                            <div className="flex items-center gap-3 flex-wrap pt-1">
                                <Button
                                    size="sm"
                                    className="rounded-full px-5"
                                    onClick={onSave}
                                    disabled={isSaving}
                                >
                                    {isSaving
                                        ? <span className="flex items-center gap-1"><span className="animate-spin h-3 w-3 border-2 border-white border-t-transparent rounded-full" />Saving...</span>
                                        : isSaved
                                            ? <span className="flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5" />Saved!</span>
                                            : <span className="flex items-center gap-1"><Save className="h-3.5 w-3.5" />Save Settings</span>
                                    }
                                </Button>

                                {p.api_key_url && (
                                    <a href={p.api_key_url} target="_blank" rel="noopener noreferrer">
                                        <Button size="sm" variant="outline" className="rounded-full px-5">
                                            <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
                                            Get API Key
                                        </Button>
                                    </a>
                                )}

                                {p.is_custom && onDelete && (
                                    <Button
                                        size="sm"
                                        variant="destructive"
                                        className="rounded-full px-5 ml-auto"
                                        onClick={onDelete}
                                    >
                                        <Trash2 className="h-3.5 w-3.5 mr-1" />Remove
                                    </Button>
                                )}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
}
