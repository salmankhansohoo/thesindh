import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import axios from 'axios';
import { toast } from 'sonner';
import AppLayout from '@/layouts/app-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
    AlertTriangle,
    CheckCircle2,
    ChevronRight,
    Code2,
    DatabaseZap,
    FileCode2,
    History as HistoryIcon,
    LoaderCircle,
    RefreshCw,
    RotateCcw,
    Search,
    Sprout,
    Table2,
    XCircle,
} from 'lucide-react';
import { useTranslation } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem, type SharedData } from '@/types';

type Translate = (key: string, fallback?: string, replacements?: Record<string, string>) => string;

interface Seeder {
    key: string;
    label: string;
    description: string;
    mode: 'add' | 'reset';
}

interface TableOperation {
    table: string;
    action: 'create' | 'alter' | 'drop';
    added: string[];
    dropped: string[];
    renamed: string[];
}

interface MigrationRow {
    name: string;
    file: string | null;
    status: 'ran' | 'pending' | 'orphaned';
    batch: number | null;
    applied_at: string | null;
    size: number | null;
    modified_at: string | null;
    operations: TableOperation[];
}

interface SeederFile {
    name: string;
    file: string;
    size: number;
    modified_at: string;
    key: string | null;
    mode: 'add' | 'reset' | null;
    runs: number;
    last_run_at: string | null;
    last_status: 'success' | 'failed' | null;
}

interface SchemaDrift {
    missing_tables: { table: string; migration: string }[];
    untracked_tables: { table: string; columns: number; content_type: boolean }[];
    missing_columns: { table: string; column: string; migration: string }[];
    untracked_columns: { table: string; column: string }[];
}

interface Run {
    id: number;
    type: 'migrate' | 'seed';
    target: string | null;
    status: 'success' | 'failed';
    source: 'web' | 'cli';
    migrations: string[];
    output: string | null;
    duration_ms: number;
    user: string | null;
    started_at: string | null;
    finished_at: string | null;
}

interface PreviewItem {
    model: string;
    label: string;
    changes?: { field: string; from: string; to: string }[];
}

interface Preview {
    created: PreviewItem[];
    updated: PreviewItem[];
    deleted: PreviewItem[];
    writes: { table: string; insert?: number; update?: number; delete?: number }[];
    stopped: { code: 'schema_change' | 'error'; detail: string } | null;
}

interface PreviewState {
    loading: boolean;
    data?: Preview;
    error?: string;
}

interface Props {
    pendingMigrations: string[];
    seeders: Seeder[];
    output?: string | null;
    migrations: MigrationRow[];
    seederFiles: SeederFile[];
    schemaDrift: SchemaDrift;
    history: Run[];
    historyEnabled: boolean;
}

const TABS = ['overview', 'migrations', 'schema', 'seeders', 'history'] as const;
type Tab = (typeof TABS)[number];
const STATUS_FILTERS = ['all', 'pending', 'ran', 'orphaned'] as const;
type StatusFilter = (typeof STATUS_FILTERS)[number];

/** "2026_10_31_000000_simplify_language_fonts" → "Simplify language fonts" */
function readableMigration(name: string) {
    const words = name.replace(/^\d{4}_\d{2}_\d{2}_\d{6}_/, '').replace(/_/g, ' ');
    return words.charAt(0).toUpperCase() + words.slice(1);
}

const formatDate = (value: string | null) => (value ? new Date(value).toLocaleString() : '—');
const formatBytes = (bytes: number | null) => (bytes === null ? '—' : bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`);

/** Tab, filter and search live in the query string so a view can be shared or reloaded. */
function useQueryParam<T extends string>(name: string, fallback: T, allowed?: readonly T[]): [T, (value: T) => void] {
    const read = () => {
        const value = new URLSearchParams(window.location.search).get(name) as T | null;
        return value !== null && (!allowed || allowed.includes(value)) ? value : fallback;
    };
    const [value, setValue] = useState<T>(read);

    const update = useCallback(
        (next: T) => {
            setValue(next);
            const url = new URL(window.location.href);
            if (next === fallback) url.searchParams.delete(name);
            else url.searchParams.set(name, next);
            window.history.replaceState(window.history.state, '', url);
        },
        [name, fallback],
    );

    return [value, update];
}

function StatusBadge({ status, t }: { status: MigrationRow['status']; t: Translate }) {
    const styles = {
        ran: 'border-green-300 text-green-700 dark:border-green-800 dark:text-green-400',
        pending: 'border-amber-300 text-amber-700 dark:border-amber-800 dark:text-amber-400',
        orphaned: 'border-red-300 text-red-700 dark:border-red-800 dark:text-red-400',
    };
    const labels = {
        ran: t('system_updates.status_ran', 'Applied'),
        pending: t('system_updates.status_pending', 'Pending'),
        orphaned: t('system_updates.status_orphaned', 'File missing'),
    };
    return (
        <Badge variant="outline" className={styles[status]}>
            {labels[status]}
        </Badge>
    );
}

/** Expandable row shell shared by every list on the page. */
function ExpandableRow({ header, actions, children, onOpenChange }: { header: ReactNode; actions?: ReactNode; children: ReactNode; onOpenChange?: (open: boolean) => void }) {
    const [open, setOpen] = useState(false);

    return (
        <Collapsible
            open={open}
            onOpenChange={(next) => {
                setOpen(next);
                onOpenChange?.(next);
            }}
            asChild
        >
            <li>
                <div className="flex items-center gap-3 px-4 py-3">
                    <CollapsibleTrigger className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 text-start">
                        <ChevronRight className={cn('mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform rtl:rotate-180', open && 'rotate-90 rtl:rotate-90')} />
                        <div className="min-w-0 flex-1">{header}</div>
                    </CollapsibleTrigger>
                    {actions}
                </div>
                <CollapsibleContent className="border-t bg-muted/30 px-4 py-4 ps-11">{children}</CollapsibleContent>
            </li>
        </Collapsible>
    );
}

/** Loads a file's source on demand. */
function SourceViewer({ type, name, t }: { type: 'migration' | 'seeder'; name: string; t: Translate }) {
    const [source, setSource] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const load = async () => {
        setLoading(true);
        try {
            const { data } = await axios.get(route('admin.system.updates.source'), { params: { type, name } });
            setSource(data.source);
        } catch {
            toast.error(t('system_updates.source_failed', 'Could not load the file.'));
        } finally {
            setLoading(false);
        }
    };

    if (source === null) {
        return (
            <Button variant="outline" size="sm" onClick={load} disabled={loading}>
                {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Code2 className="h-4 w-4" />}
                {t('system_updates.view_source', 'View source')}
            </Button>
        );
    }

    return (
        <pre dir="ltr" className="max-h-96 overflow-auto rounded-md border bg-background p-4 text-xs leading-relaxed">
            {source}
        </pre>
    );
}

function OperationsList({ operations, t }: { operations: TableOperation[]; t: Translate }) {
    if (operations.length === 0) {
        return <p className="text-sm text-muted-foreground">{t('system_updates.no_schema_ops', 'No table or column changes detected (data-only migration or raw SQL).')}</p>;
    }

    const actionLabel = {
        create: t('system_updates.op_create', 'Creates'),
        alter: t('system_updates.op_alter', 'Changes'),
        drop: t('system_updates.op_drop', 'Drops'),
    };

    return (
        <ul className="space-y-2">
            {operations.map((op) => (
                <li key={op.table} className="rounded-md border bg-background p-3 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                        <Table2 className="h-4 w-4 text-muted-foreground" />
                        <span className="text-muted-foreground">{actionLabel[op.action]}</span>
                        <code dir="ltr" className="font-medium">{op.table}</code>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5" dir="ltr">
                        {op.added.map((c) => (
                            <span key={`a-${c}`} className="rounded bg-green-100 px-1.5 py-0.5 text-xs text-green-800 dark:bg-green-950/40 dark:text-green-400">+ {c}</span>
                        ))}
                        {op.dropped.map((c) => (
                            <span key={`d-${c}`} className="rounded bg-red-100 px-1.5 py-0.5 text-xs text-red-800 dark:bg-red-950/40 dark:text-red-400">− {c}</span>
                        ))}
                        {op.renamed.map((c) => (
                            <span key={`r-${c}`} className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">{c}</span>
                        ))}
                    </div>
                </li>
            ))}
        </ul>
    );
}

/** Counts behind a preview, used for the row's status badge and the panel. */
function previewCounts(preview: Preview) {
    return {
        add: preview.created.length,
        change: preview.updated.length + preview.writes.length,
        remove: preview.deleted.length,
    };
}

/** Status badge shown on a Default data row once it has been checked. */
function PreviewStatusBadge({ state, t }: { state?: PreviewState; t: Translate }) {
    if (!state) return null;
    if (state.loading) {
        return (
            <Badge variant="outline" className="gap-1 text-muted-foreground">
                <LoaderCircle className="h-3 w-3 animate-spin" /> {t('system_updates.status_checking', 'Checking…')}
            </Badge>
        );
    }
    if (state.error || !state.data) {
        return <Badge variant="destructive">{t('system_updates.status_check_failed', 'Check failed')}</Badge>;
    }

    const { add, change, remove } = previewCounts(state.data);
    const parts = [
        add && t('system_updates.status_to_add', ':count to add', { count: String(add) }),
        change && t('system_updates.status_to_change', ':count to change', { count: String(change) }),
        remove && t('system_updates.status_to_remove', ':count to remove', { count: String(remove) }),
    ].filter(Boolean);

    if (state.data.stopped) {
        return <Badge variant="outline" className="border-amber-300 text-amber-700 dark:text-amber-400">{t('system_updates.status_partial', 'Partly checked')}</Badge>;
    }
    if (parts.length === 0) {
        return (
            <Badge variant="outline" className="gap-1 border-green-300 text-green-700 dark:border-green-800 dark:text-green-400">
                <CheckCircle2 className="h-3 w-3" /> {t('system_updates.status_up_to_date', 'Up to date')}
            </Badge>
        );
    }

    return <Badge variant="outline" className="border-amber-300 text-amber-700 dark:text-amber-400">{parts.join(' · ')}</Badge>;
}

/** What a default-data seeder would add or change, from a dry run held by the page. */
function SeederPreviewPanel({ seeder, state, onCheck, t }: { seeder: Seeder; state?: PreviewState; onCheck: () => void; t: Translate }) {
    const preview = state?.data;
    const loading = state?.loading ?? false;

    if (loading && !preview) {
        return (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <LoaderCircle className="h-4 w-4 animate-spin" /> {t('system_updates.checking', 'Checking what is missing…')}
            </p>
        );
    }
    if (state?.error) {
        return <p className="text-sm text-destructive">{state.error}</p>;
    }
    if (!preview) return null;

    const nothing = !preview.created.length && !preview.updated.length && !preview.deleted.length && !preview.writes.length;
    const byModel = (items: PreviewItem[]) =>
        Object.entries(items.reduce<Record<string, PreviewItem[]>>((groups, item) => ({ ...groups, [item.model]: [...(groups[item.model] ?? []), item] }), {}));

    return (
        <div className="space-y-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-muted-foreground">{t('system_updates.preview_note', 'Checked with a dry run that was rolled back; nothing was changed.')}</p>
                <Button variant="ghost" size="sm" onClick={onCheck} disabled={loading}>
                    <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} /> {t('system_updates.recheck', 'Check again')}
                </Button>
            </div>

            {nothing && !preview.stopped && (
                <p className="flex items-center gap-2 text-green-700 dark:text-green-400">
                    <CheckCircle2 className="h-4 w-4" />
                    {seeder.mode === 'add'
                        ? t('system_updates.nothing_missing', 'Nothing is missing. Running it would not add anything.')
                        : t('system_updates.nothing_to_reset', 'Everything already matches the defaults.')}
                </p>
            )}

            {preview.stopped && (
                <div className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                        {preview.stopped.code === 'schema_change'
                            ? t('system_updates.stopped_schema', 'The check stopped where this seeder would change the database structure (:sql). Running it for real applies that change and everything after it.', { sql: preview.stopped.detail })
                            : t('system_updates.stopped_error', 'The seeder raised an error during the check: :message', { message: preview.stopped.detail })}
                    </span>
                </div>
            )}

            {byModel(preview.created).map(([model, items]) => (
                <div key={`c-${model}`}>
                    <p className="mb-1 font-medium">{t('system_updates.would_add', 'Would add :count :model', { count: String(items.length), model })}</p>
                    <ul className="flex flex-wrap gap-1.5">
                        {items.map((item, i) => (
                            <li key={i} className="rounded bg-green-100 px-2 py-0.5 text-xs text-green-800 dark:bg-green-950/40 dark:text-green-400">+ {item.label}</li>
                        ))}
                    </ul>
                </div>
            ))}

            {byModel(preview.updated).map(([model, items]) => (
                <div key={`u-${model}`}>
                    <p className="mb-1 font-medium">{t('system_updates.would_change', 'Would change :count :model', { count: String(items.length), model })}</p>
                    <ul className="space-y-1.5">
                        {items.map((item, i) => (
                            <li key={i} className="rounded-md border bg-background p-2">
                                <span className="font-medium">{item.label}</span>
                                <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground" dir="ltr">
                                    {item.changes?.map((change) => (
                                        <li key={change.field}>
                                            <code>{change.field}</code>: <span className="line-through">{change.from}</span> → <span className="text-foreground">{change.to}</span>
                                        </li>
                                    ))}
                                </ul>
                            </li>
                        ))}
                    </ul>
                </div>
            ))}

            {byModel(preview.deleted).map(([model, items]) => (
                <div key={`d-${model}`}>
                    <p className="mb-1 font-medium text-destructive">{t('system_updates.would_delete', 'Would delete :count :model', { count: String(items.length), model })}</p>
                    <ul className="flex flex-wrap gap-1.5">
                        {items.map((item, i) => (
                            <li key={i} className="rounded bg-red-100 px-2 py-0.5 text-xs text-red-800 dark:bg-red-950/40 dark:text-red-400">− {item.label}</li>
                        ))}
                    </ul>
                </div>
            ))}

            {preview.writes.map((write) => (
                <p key={write.table} className="text-muted-foreground" dir="ltr">
                    <code>{write.table}</code>:{' '}
                    {[
                        write.insert && t('system_updates.writes_insert', ':count new row(s)', { count: String(write.insert) }),
                        write.update && t('system_updates.writes_update', ':count row update(s)', { count: String(write.update) }),
                        write.delete && t('system_updates.writes_delete', ':count row deletion(s)', { count: String(write.delete) }),
                    ].filter(Boolean).join(', ')}
                </p>
            ))}
        </div>
    );
}

function StatCard({ label, value, tone, onClick }: { label: string; value: number | string; tone?: 'warn' | 'bad' | 'good'; onClick?: () => void }) {
    const tones = { warn: 'text-amber-600 dark:text-amber-400', bad: 'text-red-600 dark:text-red-400', good: 'text-green-600 dark:text-green-400' };
    return (
        <button type="button" onClick={onClick} className="rounded-xl border bg-card p-4 text-start shadow-sm transition-colors hover:bg-muted/50">
            <div className={cn('text-2xl font-semibold', tone && tones[tone])}>{value}</div>
            <div className="text-xs text-muted-foreground">{label}</div>
        </button>
    );
}

function EmptyState({ children }: { children: ReactNode }) {
    return (
        <p className="flex items-center gap-2 rounded-lg border border-dashed px-4 py-6 text-sm text-green-700 dark:text-green-400">
            <CheckCircle2 className="h-4 w-4" /> {children}
        </p>
    );
}

export default function Updates({ pendingMigrations, seeders, output, migrations, seederFiles, schemaDrift, history, historyEnabled }: Props) {
    const { t } = useTranslation();
    const { flash } = usePage<SharedData & { flash?: { success?: string; error?: string } }>().props;
    const [running, setRunning] = useState<string | null>(null);
    const [resetTarget, setResetTarget] = useState<Seeder | null>(null);
    const [confirmText, setConfirmText] = useState('');
    const [tab, setTab] = useQueryParam<Tab>('tab', 'overview', TABS);
    const [statusFilter, setStatusFilter] = useQueryParam<StatusFilter>('status', 'all', STATUS_FILTERS);
    const [search, setSearch] = useQueryParam<string>('q', '');

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('navigation.settings', 'Settings'), href: route('admin.settings.index') },
        { title: t('system_updates.title', 'Database updates'), href: route('admin.system.updates') },
    ];

    // Results come back as flash messages after the redirect: shown as toasts by FlashToasts, and an
    // error also stays in the banner below.
    const seederLabel = (s: Seeder) => t(`system_updates.seeders.${s.key}.label`, s.label);
    const seederDescription = (s: Seeder) => t(`system_updates.seeders.${s.key}.description`, s.description);

    const post = (url: string, data: Record<string, string>, key: string) => {
        setRunning(key);
        router.post(url, data, {
            preserveScroll: true,
            onError: (errors) => toast.error(Object.values(errors)[0] ?? t('system_updates.failed', 'The update could not be run.')),
            onFinish: () => {
                setRunning(null);
                setResetTarget(null);
                setConfirmText('');
            },
        });
    };

    const runSeeder = (seeder: Seeder) => {
        if (seeder.mode === 'reset') {
            setResetTarget(seeder);
            setTab('overview');
            return;
        }
        post(route('admin.system.updates.seed'), { seeder: seeder.key }, seeder.key);
    };

    const upToDate = pendingMigrations.length === 0;
    const resetWord = 'RESET';
    const dataVersion = String(history[0]?.id ?? output ?? '');
    const seederByKey = Object.fromEntries(seeders.map((s) => [s.key, s]));

    // Dry-run results per seeder. Kept here so row headers can show a status and "Check all" can fill them.
    const [previews, setPreviews] = useState<Record<string, PreviewState>>({});
    const [checkingAll, setCheckingAll] = useState(false);

    const loadPreview = useCallback(async (key: string) => {
        setPreviews((current) => ({ ...current, [key]: { ...current[key], loading: true, error: undefined } }));
        try {
            const { data } = await axios.post(route('admin.system.updates.preview'), { seeder: key });
            setPreviews((current) => ({ ...current, [key]: { loading: false, data } }));
        } catch (e) {
            const message = axios.isAxiosError(e) ? e.response?.data?.message : null;
            setPreviews((current) => ({ ...current, [key]: { loading: false, error: message || t('system_updates.preview_failed', 'The preview could not be run.') } }));
        }
        // `t` is recreated on every render; depending on it would recreate this on every render.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Runs share one lock on the server, so check seeders one after another.
    const checkAll = async () => {
        setCheckingAll(true);
        for (const seeder of seeders) {
            await loadPreview(seeder.key);
        }
        setCheckingAll(false);
    };

    // Any run may have changed the data, so earlier results are stale.
    useEffect(() => {
        setPreviews({});
    }, [dataVersion]);

    const counts = useMemo(
        () => ({
            pending: migrations.filter((m) => m.status === 'pending').length,
            orphaned: migrations.filter((m) => m.status === 'orphaned').length,
            problems: schemaDrift.missing_tables.length + schemaDrift.missing_columns.length,
            untracked: schemaDrift.untracked_tables.filter((x) => !x.content_type).length + schemaDrift.untracked_columns.length,
        }),
        [migrations, schemaDrift],
    );

    const visibleMigrations = migrations.filter(
        (m) => (statusFilter === 'all' || m.status === statusFilter) && (!search || m.name.toLowerCase().includes(search.toLowerCase())),
    );

    const runLabel = (run: Run) =>
        run.type === 'migrate'
            ? t('system_updates.run_migrate', 'Database update')
            : seederByKey[run.target ?? ''] ? seederLabel(seederByKey[run.target ?? '']) : run.target ?? '';

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('system_updates.title', 'Database updates')} />

            <div className="w-full space-y-6 p-4 md:p-6">
                <div className="space-y-1">
                    <h1 className="text-2xl font-semibold tracking-tight">{t('system_updates.title', 'Database updates')}</h1>
                    <p className="text-muted-foreground">
                        {t('system_updates.intro', 'Apply database changes after uploading a new version of the site, without using the command line.')}
                    </p>
                </div>

                {flash?.error && (
                    <div role="alert" className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                        {flash.error}
                    </div>
                )}

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    <StatCard label={t('system_updates.stat_migrations', 'Migration files')} value={migrations.length - counts.orphaned} onClick={() => { setStatusFilter('all'); setTab('migrations'); }} />
                    <StatCard label={t('system_updates.stat_pending', 'Pending')} value={counts.pending} tone={counts.pending ? 'warn' : 'good'} onClick={() => { setStatusFilter('pending'); setTab('migrations'); }} />
                    <StatCard label={t('system_updates.stat_orphaned', 'Run but file missing')} value={counts.orphaned} tone={counts.orphaned ? 'bad' : undefined} onClick={() => { setStatusFilter('orphaned'); setTab('migrations'); }} />
                    <StatCard label={t('system_updates.stat_problems', 'Missing tables/columns')} value={counts.problems} tone={counts.problems ? 'bad' : 'good'} onClick={() => setTab('schema')} />
                    <StatCard label={t('system_updates.stat_untracked', 'Not in any migration')} value={counts.untracked} tone={counts.untracked ? 'warn' : undefined} onClick={() => setTab('schema')} />
                    <StatCard label={t('system_updates.stat_seeders', 'Seeder files')} value={seederFiles.length} onClick={() => setTab('seeders')} />
                </div>

                <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)} className="space-y-4">
                    <TabsList className="flex h-auto flex-wrap gap-1 rounded-lg bg-muted p-1">
                        {TABS.map((value) => (
                            <TabsTrigger
                                key={value}
                                value={value}
                                className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm"
                            >
                                {{
                                    overview: t('system_updates.tab_overview', 'Overview'),
                                    migrations: t('system_updates.tab_migrations', 'Migrations'),
                                    schema: t('system_updates.tab_schema', 'Schema check'),
                                    seeders: t('system_updates.tab_seeders', 'Seeders'),
                                    history: t('system_updates.tab_history', 'History'),
                                }[value]}
                            </TabsTrigger>
                        ))}
                    </TabsList>

                    {/* Overview: apply updates and default data */}
                    <TabsContent value="overview" className="space-y-6">
                        {resetTarget && (
                            <Card className="border-amber-300">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
                                        <AlertTriangle className="h-5 w-5" />
                                        {t('system_updates.reset_title', 'Reset :name?', { name: seederLabel(resetTarget) })}
                                    </CardTitle>
                                    <CardDescription>{seederDescription(resetTarget)}</CardDescription>
                                    <p className="text-xs text-amber-800 dark:text-amber-300">
                                        {t('system_updates.reset_backup_note', "Super Admins only. A database backup is made first unless there is one from the last hour; if it can't be made, nothing is reset.")}
                                    </p>
                                </CardHeader>
                                <CardContent>
                                    <form
                                        className="flex flex-col gap-3 sm:flex-row sm:items-end"
                                        onSubmit={(e) => {
                                            e.preventDefault();
                                            post(route('admin.system.updates.seed'), { seeder: resetTarget.key, confirm: confirmText }, resetTarget.key);
                                        }}
                                    >
                                        <div className="flex-1 space-y-2">
                                            <Label htmlFor="confirm-reset">{t('system_updates.type_reset', 'Type RESET to confirm')}</Label>
                                            <Input id="confirm-reset" dir="ltr" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} autoComplete="off" autoFocus />
                                        </div>
                                        <div className="flex gap-2">
                                            <Button type="button" variant="outline" onClick={() => setResetTarget(null)}>
                                                {t('common.cancel', 'Cancel')}
                                            </Button>
                                            <Button type="submit" variant="destructive" disabled={confirmText !== resetWord || running !== null}>
                                                {running === resetTarget.key && <LoaderCircle className="h-4 w-4 animate-spin" />}
                                                {t('system_updates.reset_confirm', 'Reset to defaults')}
                                            </Button>
                                        </div>
                                    </form>
                                </CardContent>
                            </Card>
                        )}

                        <div className="grid gap-6 xl:grid-cols-5">
                            <Card className="xl:col-span-2">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <DatabaseZap className="h-5 w-5 text-primary" />
                                        {t('system_updates.updates', 'Updates')}
                                    </CardTitle>
                                    <CardDescription>
                                        {upToDate
                                            ? t('system_updates.up_to_date_description', 'Your database matches this version of the site.')
                                            : t('system_updates.pending_description', ':count update(s) waiting to be applied.', { count: String(pendingMigrations.length) })}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {upToDate ? (
                                        <p className="flex items-center gap-2 text-sm text-green-700 dark:text-green-400">
                                            <CheckCircle2 className="h-4 w-4" /> {t('system_updates.up_to_date', 'Up to date')}
                                        </p>
                                    ) : (
                                        <>
                                            <ul className="divide-y rounded-lg border">
                                                {pendingMigrations.map((name) => (
                                                    <li key={name} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
                                                        <span>{readableMigration(name)}</span>
                                                        <code dir="ltr" className="text-xs text-muted-foreground">{name}</code>
                                                    </li>
                                                ))}
                                            </ul>
                                            <p className="text-xs text-muted-foreground">
                                                {t('system_updates.backup_hint', 'A database backup is made first unless there is one from the last hour, and nothing changes if it fails. Updates run one at a time and the site stays online.')}
                                            </p>
                                            <Button onClick={() => post(route('admin.system.updates.migrate'), {}, 'migrate')} disabled={running !== null}>
                                                {running === 'migrate' ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <DatabaseZap className="h-4 w-4" />}
                                                {running === 'migrate' ? t('system_updates.applying', 'Applying updates…') : t('system_updates.run', 'Run updates')}
                                            </Button>
                                        </>
                                    )}
                                    {output && (
                                        <div className="space-y-2">
                                            <p className="text-sm font-medium">{t('system_updates.last_run', 'Last run')}</p>
                                            <pre dir="ltr" className="max-h-64 overflow-auto rounded-md bg-muted p-3 text-xs leading-relaxed whitespace-pre-wrap">{output}</pre>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>

                            <Card className="xl:col-span-3">
                                <CardHeader>
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <CardTitle className="flex items-center gap-2">
                                            <Sprout className="h-5 w-5 text-primary" />
                                            {t('system_updates.default_data', 'Default data')}
                                        </CardTitle>
                                        <Button variant="outline" size="sm" onClick={checkAll} disabled={checkingAll || running !== null}>
                                            {checkingAll ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                                            {checkingAll ? t('system_updates.checking_all', 'Checking…') : t('system_updates.check_all', 'Check all')}
                                        </Button>
                                    </div>
                                    <CardDescription>
                                        {t('system_updates.default_data_description_kinds', '“Adds only” seeders never change existing records; “Resets” put records back to their defaults. Open a row, or use Check all, to see what each would actually add or change.')}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <ul className="divide-y rounded-lg border">
                                        {seeders.map((seeder) => (
                                            <SeederOverviewRow key={seeder.key} seeder={seeder} label={seederLabel(seeder)} description={seederDescription(seeder)} running={running} onRun={() => runSeeder(seeder)} state={previews[seeder.key]} onCheck={() => loadPreview(seeder.key)} t={t} />
                                        ))}
                                    </ul>
                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent>

                    {/* Every migration file, plus runs whose file is gone */}
                    <TabsContent value="migrations">
                        <Card>
                            <CardHeader className="gap-3">
                                <div className="flex flex-wrap items-center gap-2">
                                    {STATUS_FILTERS.map((value) => (
                                        <Button key={value} size="sm" variant={statusFilter === value ? 'default' : 'outline'} onClick={() => setStatusFilter(value)}>
                                            {{
                                                all: t('system_updates.filter_all', 'All'),
                                                pending: t('system_updates.status_pending', 'Pending'),
                                                ran: t('system_updates.status_ran', 'Applied'),
                                                orphaned: t('system_updates.status_orphaned', 'File missing'),
                                            }[value]}
                                            <span className="text-xs opacity-70">
                                                {value === 'all' ? migrations.length : migrations.filter((m) => m.status === value).length}
                                            </span>
                                        </Button>
                                    ))}
                                    <div className="relative ms-auto w-full sm:w-72">
                                        <Search className="pointer-events-none absolute start-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('system_updates.search_migrations', 'Search migrations')} className="ps-8" />
                                    </div>
                                </div>
                                {statusFilter === 'orphaned' && (
                                    <CardDescription>
                                        {t('system_updates.orphaned_help', 'These are recorded as applied in the database, but their files are no longer in this version of the site (renamed, deleted, or from another branch).')}
                                    </CardDescription>
                                )}
                            </CardHeader>
                            <CardContent>
                                {visibleMigrations.length === 0 ? (
                                    <EmptyState>{t('system_updates.no_migrations_match', 'No migrations match this filter.')}</EmptyState>
                                ) : (
                                    <ul className="divide-y rounded-lg border">
                                        {visibleMigrations.map((m) => (
                                            <ExpandableRow
                                                key={m.name}
                                                header={
                                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                                        <span className="font-medium">{readableMigration(m.name)}</span>
                                                        <StatusBadge status={m.status} t={t} />
                                                        {m.batch !== null && <span className="text-xs text-muted-foreground">{t('system_updates.batch', 'Batch :batch', { batch: String(m.batch) })}</span>}
                                                        <code dir="ltr" className="basis-full text-xs text-muted-foreground">{m.name}</code>
                                                    </div>
                                                }
                                            >
                                                <div className="space-y-4">
                                                    <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-4">
                                                        <div><dt className="text-xs text-muted-foreground">{t('system_updates.file', 'File')}</dt><dd dir="ltr" className="break-all">{m.file ?? t('system_updates.file_missing', 'Not found in this version')}</dd></div>
                                                        <div><dt className="text-xs text-muted-foreground">{t('system_updates.applied_at', 'Applied')}</dt><dd>{m.status === 'pending' ? '—' : m.applied_at ? formatDate(m.applied_at) : t('system_updates.before_tracking', 'Before tracking started')}</dd></div>
                                                        <div><dt className="text-xs text-muted-foreground">{t('system_updates.size', 'Size')}</dt><dd>{formatBytes(m.size)}</dd></div>
                                                        <div><dt className="text-xs text-muted-foreground">{t('system_updates.modified', 'File modified')}</dt><dd>{formatDate(m.modified_at)}</dd></div>
                                                    </dl>
                                                    {m.file && <OperationsList operations={m.operations} t={t} />}
                                                    {m.file && <SourceViewer type="migration" name={m.name} t={t} />}
                                                </div>
                                            </ExpandableRow>
                                        ))}
                                    </ul>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* Drift between migration files and the live database */}
                    <TabsContent value="schema" className="space-y-6">
                        <p className="text-sm text-muted-foreground">
                            {t('system_updates.schema_help', 'Worked out by reading every migration file in order and comparing the result with the live database. Changes made with raw SQL show up as “not in any migration”.')}
                        </p>
                        <div className="grid gap-6 lg:grid-cols-2">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2 text-base"><XCircle className="h-4 w-4 text-red-600" />{t('system_updates.missing_tables', 'Missing tables')}</CardTitle>
                                    <CardDescription>{t('system_updates.missing_tables_help', 'Created by a migration but not in the database. Usually a pending migration.')}</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    {schemaDrift.missing_tables.length === 0 ? <EmptyState>{t('system_updates.none_missing', 'Nothing missing.')}</EmptyState> : (
                                        <ul className="divide-y rounded-lg border text-sm" dir="ltr">
                                            {schemaDrift.missing_tables.map((x) => (
                                                <li key={x.table} className="flex flex-wrap justify-between gap-2 px-4 py-2.5"><code className="font-medium">{x.table}</code><code className="text-xs text-muted-foreground">{x.migration}</code></li>
                                            ))}
                                        </ul>
                                    )}
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2 text-base"><XCircle className="h-4 w-4 text-red-600" />{t('system_updates.missing_columns', 'Missing columns')}</CardTitle>
                                    <CardDescription>{t('system_updates.missing_columns_help', 'Added by a migration but not in the table.')}</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    {schemaDrift.missing_columns.length === 0 ? <EmptyState>{t('system_updates.none_missing', 'Nothing missing.')}</EmptyState> : (
                                        <ul className="divide-y rounded-lg border text-sm" dir="ltr">
                                            {schemaDrift.missing_columns.map((x) => (
                                                <li key={`${x.table}.${x.column}`} className="flex flex-wrap justify-between gap-2 px-4 py-2.5"><code className="font-medium">{x.table}.{x.column}</code><code className="text-xs text-muted-foreground">{x.migration}</code></li>
                                            ))}
                                        </ul>
                                    )}
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2 text-base"><AlertTriangle className="h-4 w-4 text-amber-600" />{t('system_updates.untracked_tables', 'Tables not in any migration')}</CardTitle>
                                    <CardDescription>{t('system_updates.untracked_tables_help', 'In the database, but no migration creates them.')}</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    {schemaDrift.untracked_tables.length === 0 ? <EmptyState>{t('system_updates.none_untracked', 'Everything is accounted for.')}</EmptyState> : (
                                        <ul className="divide-y rounded-lg border text-sm">
                                            {schemaDrift.untracked_tables.map((x) => (
                                                <li key={x.table} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                                                    <code dir="ltr" className="font-medium">{x.table}</code>
                                                    <span className="flex items-center gap-2 text-xs text-muted-foreground">
                                                        {x.content_type && <Badge variant="secondary">{t('system_updates.content_type_table', 'Content-Type Builder')}</Badge>}
                                                        {t('system_updates.column_count', ':count columns', { count: String(x.columns) })}
                                                    </span>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2 text-base"><AlertTriangle className="h-4 w-4 text-amber-600" />{t('system_updates.untracked_columns', 'Columns not in any migration')}</CardTitle>
                                    <CardDescription>{t('system_updates.untracked_columns_help', 'In a migration-created table, but no migration adds them.')}</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    {schemaDrift.untracked_columns.length === 0 ? <EmptyState>{t('system_updates.none_untracked', 'Everything is accounted for.')}</EmptyState> : (
                                        <ul className="divide-y rounded-lg border text-sm" dir="ltr">
                                            {schemaDrift.untracked_columns.map((x) => (
                                                <li key={`${x.table}.${x.column}`} className="px-4 py-2.5"><code>{x.table}.{x.column}</code></li>
                                            ))}
                                        </ul>
                                    )}
                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent>

                    {/* All seeder files */}
                    <TabsContent value="seeders">
                        <Card>
                            <CardHeader>
                                <CardDescription>
                                    {t('system_updates.seeders_help', 'Every seeder in database/seeders. Only those listed under Default data can be run from here; the rest (for example ones that create users with default passwords) are command-line only.')}
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <ul className="divide-y rounded-lg border">
                                    {seederFiles.map((file) => {
                                        const runnable = file.key ? seederByKey[file.key] : null;
                                        return (
                                            <ExpandableRow
                                                key={file.name}
                                                header={
                                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                                        <FileCode2 className="h-4 w-4 text-muted-foreground" />
                                                        <span className="font-medium" dir="ltr">{file.name}</span>
                                                        {runnable ? (
                                                            <Badge variant="outline" className={file.mode === 'reset' ? 'border-amber-300 text-amber-700 dark:text-amber-400' : ''}>
                                                                {file.mode === 'reset' ? t('system_updates.kind_reset', 'Resets') : t('system_updates.kind_add', 'Adds only')}
                                                            </Badge>
                                                        ) : (
                                                            <Badge variant="secondary">{t('system_updates.cli_only', 'Command line only')}</Badge>
                                                        )}
                                                        {file.last_status === 'failed' && <Badge variant="destructive">{t('system_updates.last_failed', 'Last run failed')}</Badge>}
                                                        <span className="text-xs text-muted-foreground">
                                                            {file.runs > 0
                                                                ? t('system_updates.runs_summary', 'Run :count time(s), last :date', { count: String(file.runs), date: formatDate(file.last_run_at) })
                                                                : t('system_updates.never_run', 'Not run from here yet')}
                                                        </span>
                                                    </div>
                                                }
                                                actions={
                                                    runnable && (
                                                        <Button variant="outline" size="sm" className="shrink-0" onClick={() => runSeeder(runnable)} disabled={running !== null}>
                                                            {running === runnable.key ? <LoaderCircle className="h-4 w-4 animate-spin" /> : runnable.mode === 'reset' ? <RotateCcw className="h-4 w-4" /> : <Sprout className="h-4 w-4" />}
                                                            {t('system_updates.run_seeder', 'Run')}
                                                        </Button>
                                                    )
                                                }
                                            >
                                                <div className="space-y-3">
                                                    <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-3">
                                                        <div><dt className="text-xs text-muted-foreground">{t('system_updates.file', 'File')}</dt><dd dir="ltr" className="break-all">{file.file}</dd></div>
                                                        <div><dt className="text-xs text-muted-foreground">{t('system_updates.size', 'Size')}</dt><dd>{formatBytes(file.size)}</dd></div>
                                                        <div><dt className="text-xs text-muted-foreground">{t('system_updates.modified', 'File modified')}</dt><dd>{formatDate(file.modified_at)}</dd></div>
                                                    </dl>
                                                    <SourceViewer type="seeder" name={file.name} t={t} />
                                                </div>
                                            </ExpandableRow>
                                        );
                                    })}
                                </ul>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* Run history */}
                    <TabsContent value="history">
                        <Card>
                            <CardContent className="pt-6">
                                {!historyEnabled ? (
                                    <p className="flex items-start gap-2 text-sm text-muted-foreground">
                                        <HistoryIcon className="mt-0.5 h-4 w-4 shrink-0" />
                                        {t('system_updates.history_pending', 'History starts once the pending updates are applied (they add the table that records each run).')}
                                    </p>
                                ) : history.length === 0 ? (
                                    <p className="text-sm text-muted-foreground">{t('system_updates.history_empty', 'No updates have been run yet.')}</p>
                                ) : (
                                    <ul className="divide-y rounded-lg border">
                                        {history.map((run) => (
                                            <ExpandableRow
                                                key={run.id}
                                                header={
                                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                                        {run.status === 'success' ? <CheckCircle2 className="h-4 w-4 text-green-600" /> : <XCircle className="h-4 w-4 text-red-600" />}
                                                        <span className="font-medium">{runLabel(run)}</span>
                                                        {run.type === 'migrate' && run.migrations.length > 0 && (
                                                            <Badge variant="outline">{t('system_updates.applied_count', ':count applied', { count: String(run.migrations.length) })}</Badge>
                                                        )}
                                                        <span className="text-xs text-muted-foreground">
                                                            {formatDate(run.finished_at)} · {run.user ?? (run.source === 'cli' ? t('system_updates.command_line', 'Command line') : '—')} · {(run.duration_ms / 1000).toFixed(1)}s
                                                        </span>
                                                    </div>
                                                }
                                            >
                                                <div className="space-y-3">
                                                    {run.migrations.length > 0 && (
                                                        <ul className="space-y-1 text-sm" dir="ltr">
                                                            {run.migrations.map((name) => <li key={name}><code className="text-xs">{name}</code></li>)}
                                                        </ul>
                                                    )}
                                                    <pre dir="ltr" className="max-h-80 overflow-auto rounded-md border bg-background p-3 text-xs leading-relaxed whitespace-pre-wrap">{run.output || '—'}</pre>
                                                </div>
                                            </ExpandableRow>
                                        ))}
                                    </ul>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </div>
        </AppLayout>
    );
}

/** Kind of seeder: describes what running it does, not whether anything is missing. */
function SeederKindBadge({ mode, t }: { mode: Seeder['mode']; t: Translate }) {
    return mode === 'reset' ? (
        <Badge variant="outline" className="border-amber-300 text-amber-700 dark:text-amber-400" title={t('system_updates.kind_reset_hint', 'Puts existing records back to their defaults.')}>
            {t('system_updates.kind_reset', 'Resets')}
        </Badge>
    ) : (
        <Badge variant="outline" className="text-muted-foreground" title={t('system_updates.kind_add_hint', 'Only creates what is missing; never changes existing records.')}>
            {t('system_updates.kind_add', 'Adds only')}
        </Badge>
    );
}

/** A Default data row: collapsed by default; opening it checks what is missing (dry run). */
function SeederOverviewRow({ seeder, label, description, running, onRun, state, onCheck, t }: { seeder: Seeder; label: string; description: string; running: string | null; onRun: () => void; state?: PreviewState; onCheck: () => void; t: Translate }) {
    const [open, setOpen] = useState(false);

    // Check when opened, and again if results were cleared by a run while it stays open.
    useEffect(() => {
        if (open && !state) onCheck();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, state]);

    return (
        <ExpandableRow
            onOpenChange={setOpen}
            header={
                <div className="space-y-1">
                    <p className="flex flex-wrap items-center gap-2 font-medium">
                        {label}
                        <SeederKindBadge mode={seeder.mode} t={t} />
                        <PreviewStatusBadge state={state} t={t} />
                    </p>
                    <p className="text-sm text-muted-foreground">{description}</p>
                </div>
            }
            actions={
                <Button variant="outline" size="sm" className="shrink-0" onClick={onRun} disabled={running !== null}>
                    {running === seeder.key ? <LoaderCircle className="h-4 w-4 animate-spin" /> : seeder.mode === 'reset' ? <RotateCcw className="h-4 w-4" /> : <Sprout className="h-4 w-4" />}
                    {t('system_updates.run_seeder', 'Run')}
                </Button>
            }
        >
            <SeederPreviewPanel seeder={seeder} state={state} onCheck={onCheck} t={t} />
        </ExpandableRow>
    );
}
