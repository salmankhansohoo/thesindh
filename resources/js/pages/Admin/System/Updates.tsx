import { useEffect, useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import { toast } from 'sonner';
import AppLayout from '@/layouts/app-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AlertTriangle, CheckCircle2, DatabaseZap, LoaderCircle, RotateCcw, Sprout } from 'lucide-react';
import { useTranslation } from '@/contexts/LanguageContext';
import { type BreadcrumbItem, type SharedData } from '@/types';

interface Seeder {
    key: string;
    label: string;
    description: string;
    mode: 'add' | 'reset';
}

interface Props {
    pendingMigrations: string[];
    seeders: Seeder[];
    output?: string | null;
}

/** "2026_10_31_000000_simplify_language_fonts" → "Simplify language fonts" */
function readableMigration(name: string) {
    const words = name.replace(/^\d{4}_\d{2}_\d{2}_\d{6}_/, '').replace(/_/g, ' ');
    return words.charAt(0).toUpperCase() + words.slice(1);
}

export default function Updates({ pendingMigrations, seeders, output }: Props) {
    const { t } = useTranslation();
    const { flash } = usePage<SharedData & { flash?: { success?: string; error?: string } }>().props;
    const [running, setRunning] = useState<string | null>(null);
    const [resetTarget, setResetTarget] = useState<Seeder | null>(null);
    const [confirmText, setConfirmText] = useState('');

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('navigation.settings', 'Settings'), href: route('admin.settings.index') },
        { title: t('system_updates.title', 'Database updates'), href: route('admin.system.updates') },
    ];

    // Results come back as flash messages after the redirect; surface them as toasts.
    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash?.success, flash?.error]);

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
            return;
        }
        post(route('admin.system.updates.seed'), { seeder: seeder.key }, seeder.key);
    };

    const upToDate = pendingMigrations.length === 0;
    const resetWord = 'RESET';

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('system_updates.title', 'Database updates')} />

            <div className="mx-auto w-full max-w-4xl space-y-6 p-4 md:p-6">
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

                {/* Migrations */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <DatabaseZap className="h-5 w-5 text-primary" />
                            {t('system_updates.updates', 'Updates')}
                        </CardTitle>
                        <CardDescription>
                            {upToDate
                                ? t('system_updates.up_to_date_description', 'Your database matches this version of the site.')
                                : t('system_updates.pending_description', ':count update(s) waiting to be applied.').replace(':count', String(pendingMigrations.length))}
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
                                    {t('system_updates.backup_hint', 'Take a database backup first if your host offers one. Updates run one at a time and the site stays online.')}
                                </p>
                                <Button onClick={() => post(route('admin.system.updates.migrate'), {}, 'migrate')} disabled={running !== null}>
                                    {running === 'migrate' ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <DatabaseZap className="h-4 w-4" />}
                                    {running === 'migrate' ? t('system_updates.applying', 'Applying updates…') : t('system_updates.run', 'Run updates')}
                                </Button>
                            </>
                        )}
                    </CardContent>
                </Card>

                {/* Seeders */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Sprout className="h-5 w-5 text-primary" />
                            {t('system_updates.default_data', 'Default data')}
                        </CardTitle>
                        <CardDescription>
                            {t('system_updates.default_data_description', '“Add missing” never changes existing records; “Reset” puts records back to their defaults.')}
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ul className="divide-y rounded-lg border">
                            {seeders.map((seeder) => (
                                <li key={seeder.key} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="space-y-1">
                                        <p className="flex items-center gap-2 font-medium">
                                            {seederLabel(seeder)}
                                            {seeder.mode === 'reset' ? (
                                                <Badge variant="outline" className="border-amber-300 text-amber-700 dark:text-amber-400">
                                                    {t('system_updates.mode_reset', 'Reset')}
                                                </Badge>
                                            ) : (
                                                <Badge variant="outline">{t('system_updates.mode_add', 'Add missing')}</Badge>
                                            )}
                                        </p>
                                        <p className="text-sm text-muted-foreground">{seederDescription(seeder)}</p>
                                    </div>
                                    <Button variant="outline" size="sm" className="shrink-0" onClick={() => runSeeder(seeder)} disabled={running !== null}>
                                        {running === seeder.key ? (
                                            <LoaderCircle className="h-4 w-4 animate-spin" />
                                        ) : seeder.mode === 'reset' ? (
                                            <RotateCcw className="h-4 w-4" />
                                        ) : (
                                            <Sprout className="h-4 w-4" />
                                        )}
                                        {t('system_updates.run_seeder', 'Run')}
                                    </Button>
                                </li>
                            ))}
                        </ul>
                    </CardContent>
                </Card>

                {/* Confirmation for reset seeders (in-page, no browser dialogs) */}
                {resetTarget && (
                    <Card className="border-amber-300">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
                                <AlertTriangle className="h-5 w-5" />
                                {t('system_updates.reset_title', 'Reset :name?').replace(':name', seederLabel(resetTarget))}
                            </CardTitle>
                            <CardDescription>{seederDescription(resetTarget)}</CardDescription>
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

                {output && (
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">{t('system_updates.last_run', 'Last run')}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <pre dir="ltr" className="max-h-80 overflow-auto rounded-md bg-muted p-4 text-xs leading-relaxed whitespace-pre-wrap">
                                {output}
                            </pre>
                        </CardContent>
                    </Card>
                )}
            </div>
        </AppLayout>
    );
}
