import React, { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { type BreadcrumbItem, type User } from '@/types';
import { Bot, Plus, Settings, Zap, ArrowLeft } from 'lucide-react';
import { ProviderCard, type Provider } from './ProviderCard';
import { useConfirmDialog } from '@/components/confirm-dialog';
import { useTranslation } from '@/contexts/LanguageContext';
import { toast } from 'sonner';

interface Props {
    providers: Provider[];
    customProviders: Provider[];
    activeProvider: string;
    migrationRequired?: boolean;
    auth: { user: User };
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: route('admin.dashboard') },
    { title: 'Settings', href: route('admin.settings.index') },
    { title: 'AI Providers', href: route('admin.settings.ai-providers') },
];

export default function AIProviders({ providers: initialProviders, customProviders: initialCustom, migrationRequired = false, auth }: Props) {
    const { t } = useTranslation();
    const { confirm: confirmDialog } = useConfirmDialog();
    const [providers, setProviders] = useState<Provider[]>(initialProviders);
    const [customProviders, setCustomProviders] = useState<Provider[]>(initialCustom);
    const [saving, setSaving] = useState<Record<string, boolean>>({});
    const [saved, setSaved] = useState<Record<string, boolean>>({});
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [expanded, setExpanded] = useState<Record<string, boolean>>({});
    const [apiKeyVisible, setApiKeyVisible] = useState<Record<string, boolean>>({});
    const [localKeys, setLocalKeys] = useState<Record<string, string>>({});
    const [localModels, setLocalModels] = useState<Record<string, string>>({});
    const [localBaseUrls, setLocalBaseUrls] = useState<Record<string, string>>({});
    const [localExtra, setLocalExtra] = useState<Record<string, Record<string, any>>>({});

    const [showAddCustom, setShowAddCustom] = useState(false);
    const [customForm, setCustomForm] = useState({ name: '', base_url: '', api_key: '', model: '' });
    const [addingCustom, setAddingCustom] = useState(false);

    const allProviders = [...providers, ...customProviders];

    const handleToggleEnabled = (key: string) => {
        const wasEnabled = allProviders.find(x => x.key === key)?.is_enabled ?? false;
        setProviders(prev => prev.map(p => p.key === key ? { ...p, is_enabled: !p.is_enabled } : p));
        setCustomProviders(prev => prev.map(p => p.key === key ? { ...p, is_enabled: !p.is_enabled } : p));
        if (!wasEnabled) {
            setExpanded(e => ({ ...e, [key]: true }));
        }
    };

    const handleSave = async (p: Provider) => {
        setSaving(s => ({ ...s, [p.key]: true }));
        setErrors(e => ({ ...e, [p.key]: '' }));
        try {
            const current = allProviders.find(x => x.key === p.key)!;
            await axios.put(route('admin.settings.ai-providers.update', p.key), {
                is_enabled: current.is_enabled,
                api_key:    localKeys[p.key] || undefined,
                model:      localModels[p.key] || p.model || p.default_model,
                base_url:   localBaseUrls[p.key] || p.base_url,
                extra:      localExtra[p.key] || p.extra,
            });
            setSaved(s => ({ ...s, [p.key]: true }));
            setLocalKeys(k => { const n = {...k}; delete n[p.key]; return n; });
            if (localKeys[p.key]) {
                setProviders(prev => prev.map(x => x.key === p.key ? { ...x, api_key_set: true } : x));
                setCustomProviders(prev => prev.map(x => x.key === p.key ? { ...x, api_key_set: true } : x));
            }
            setTimeout(() => setSaved(s => ({ ...s, [p.key]: false })), 2500);
        } catch (err: any) {
            setErrors(e => ({ ...e, [p.key]: err.response?.data?.message ?? 'Failed to save.' }));
        } finally {
            setSaving(s => ({ ...s, [p.key]: false }));
        }
    };

    const handleDeleteCustom = async (key: string) => {
        if (!(await confirmDialog({ description: t('admin.dialogs.remove_provider', 'Remove this custom provider?'), confirmLabel: t('admin.dialogs.remove', 'Remove'), destructive: true }))) return;
        try {
            await axios.delete(route('admin.settings.ai-providers.destroy', key));
            setCustomProviders(prev => prev.filter(p => p.key !== key));
        } catch {
            toast.error(t('admin.dialogs.remove_provider_failed', 'Failed to remove provider.'));
        }
    };

    const handleAddCustom = async () => {
        if (!customForm.name || !customForm.base_url) return;
        setAddingCustom(true);
        try {
            const { data } = await axios.post(route('admin.settings.ai-providers.store-custom'), customForm);
            setCustomProviders(prev => [...prev, {
                key: data.key, name: customForm.name, description: 'Custom provider',
                api_key_url: null, is_free: false, has_free_tier: false,
                models: [], default_model: customForm.model || null,
                base_url: customForm.base_url, is_enabled: true, is_custom: true,
                api_key_set: !!customForm.api_key, extra: {},
            }]);
            setCustomForm({ name: '', base_url: '', api_key: '', model: '' });
            setShowAddCustom(false);
        } catch (err: any) {
            toast.error(err.response?.data?.message ?? t('admin.dialogs.add_provider_failed', 'Failed to add provider.'));
        } finally {
            setAddingCustom(false);
        }
    };

    const renderCard = (p: Provider) => (
        <ProviderCard
            key={p.key}
            p={p}
            isExpanded={expanded[p.key] ?? false}
            isSaving={saving[p.key] ?? false}
            isSaved={saved[p.key] ?? false}
            error={errors[p.key] ?? ''}
            currentEnabled={allProviders.find(x => x.key === p.key)?.is_enabled ?? p.is_enabled}
            apiKeyVisible={apiKeyVisible[p.key] ?? false}
            localKey={localKeys[p.key] ?? ''}
            localModel={localModels[p.key] ?? ''}
            localBaseUrl={localBaseUrls[p.key] ?? ''}
            localExtra={localExtra[p.key] ?? {}}
            onToggleEnabled={() => handleToggleEnabled(p.key)}
            onToggleExpanded={() => setExpanded(e => ({ ...e, [p.key]: !e[p.key] }))}
            onToggleApiKeyVisible={() => setApiKeyVisible(v => ({ ...v, [p.key]: !v[p.key] }))}
            onKeyChange={v => setLocalKeys(k => ({ ...k, [p.key]: v }))}
            onModelChange={v => setLocalModels(m => ({ ...m, [p.key]: v }))}
            onBaseUrlChange={v => setLocalBaseUrls(u => ({ ...u, [p.key]: v }))}
            onExtraChange={(field, v) => setLocalExtra(x => ({ ...x, [p.key]: { ...(x[p.key] ?? {}), [field]: v } }))}
            onSave={() => handleSave(p)}
            onDelete={p.is_custom ? () => handleDeleteCustom(p.key) : undefined}
        />
    );

    return (
        <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
            <Head title="AI Providers" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between flex-wrap gap-3">
                    <div className="flex items-center gap-3">
                        <Link href={route('admin.settings.index')}>
                            <Button variant="ghost" size="sm" className="rounded-full">
                                <ArrowLeft className="h-4 w-4 mr-1.5" />Back
                            </Button>
                        </Link>
                        <div>
                            <h1 className="text-2xl font-bold flex items-center gap-2">
                                <Bot className="h-6 w-6 text-primary" />AI Translation Providers
                            </h1>
                            <p className="text-sm text-muted-foreground">Enable providers and configure API keys. Only enabled providers appear in the translation panel.</p>
                        </div>
                    </div>
                    <Link href={route('admin.translations.index') + '?tab=ai-translation'}>
                        <Button className="rounded-full px-5 shadow-lg" size="sm">
                            <Zap className="h-4 w-4 mr-1.5" />Go to Translations
                        </Button>
                    </Link>
                </div>

                {migrationRequired && (
                    <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100">
                        <strong>Database update required.</strong> The AI provider tables have not been migrated on this server yet.
                        SSH in and run <code className="rounded bg-black/10 px-1.5 py-0.5">php artisan migrate --force</code>, then reload this page.
                    </div>
                )}

                {/* Hint banner */}
                <div className="rounded-2xl bg-primary/5 border border-primary/20 p-4 flex items-start gap-3">
                    <Settings className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <div className="text-sm">
                        <strong>How it works:</strong> Enable one or more providers below and add their API keys.
                        Free providers (MyMemory, LibreTranslate) work without a key.
                        The toggled-on providers will appear in the translation panel for selection.
                    </div>
                </div>

                {/* Built-in providers */}
                <div>
                    <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Built-in Providers</h2>
                    <div className="space-y-3">
                        {providers.map(renderCard)}
                    </div>
                </div>

                {/* Custom providers */}
                {(customProviders.length > 0 || showAddCustom) && (
                    <div>
                        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">Custom Providers</h2>
                        <div className="space-y-3">
                            {customProviders.map(renderCard)}
                        </div>
                    </div>
                )}

                {/* Add custom provider */}
                <div>
                    {!showAddCustom ? (
                        <Button
                            variant="outline"
                            className="rounded-full px-6 border-dashed"
                            onClick={() => setShowAddCustom(true)}
                        >
                            <Plus className="h-4 w-4 mr-2" />Add Custom Provider
                        </Button>
                    ) : (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="rounded-2xl border border-dashed bg-muted/20 p-5 space-y-4"
                        >
                            <h3 className="font-semibold text-sm flex items-center gap-2">
                                <Plus className="h-4 w-4" />Add a Custom OpenAI-Compatible Provider
                            </h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-semibold mb-1 block">Provider Name *</label>
                                    <input
                                        type="text"
                                        value={customForm.name}
                                        onChange={e => setCustomForm(f => ({ ...f, name: e.target.value }))}
                                        placeholder="e.g. Ollama Local"
                                        className="w-full text-sm border rounded-lg px-3 py-2 bg-background"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-semibold mb-1 block">Base URL *</label>
                                    <input
                                        type="url"
                                        value={customForm.base_url}
                                        onChange={e => setCustomForm(f => ({ ...f, base_url: e.target.value }))}
                                        placeholder="https://api.example.com/v1"
                                        className="w-full text-sm border rounded-lg px-3 py-2 bg-background"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-semibold mb-1 block">API Key (optional)</label>
                                    <input
                                        type="password"
                                        value={customForm.api_key}
                                        onChange={e => setCustomForm(f => ({ ...f, api_key: e.target.value }))}
                                        placeholder="sk-..."
                                        className="w-full text-sm border rounded-lg px-3 py-2 bg-background"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-semibold mb-1 block">Model name (optional)</label>
                                    <input
                                        type="text"
                                        value={customForm.model}
                                        onChange={e => setCustomForm(f => ({ ...f, model: e.target.value }))}
                                        placeholder="e.g. llama3, mistral"
                                        className="w-full text-sm border rounded-lg px-3 py-2 bg-background"
                                    />
                                </div>
                            </div>
                            <div className="flex gap-3">
                                <Button
                                    size="sm"
                                    className="rounded-full px-5"
                                    onClick={handleAddCustom}
                                    disabled={addingCustom || !customForm.name || !customForm.base_url}
                                >
                                    {addingCustom ? 'Adding...' : 'Add Provider'}
                                </Button>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    className="rounded-full"
                                    onClick={() => { setShowAddCustom(false); setCustomForm({ name: '', base_url: '', api_key: '', model: '' }); }}
                                >
                                    Cancel
                                </Button>
                            </div>
                        </motion.div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
