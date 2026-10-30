import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, CopyX, Crown, FileWarning, FolderOpen, HardDrive, Layers, Trash2, Type } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type User as AuthUser } from '@/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useTranslation } from '@/contexts/LanguageContext';
import { toast } from 'sonner';
import axios from 'axios';

type Translate = (key: string, fallback?: string, replacements?: Record<string, string>) => string;

interface Usage {
    language: string;
    role: 'body' | 'headings' | 'ui';
}

interface Note {
    code: 'registered_again' | 'copied_file' | 'unregistered_copy';
    name?: string;
}

interface Reason {
    code: 'name_match' | 'registered_first' | 'earliest_active' | 'oldest_file';
    name?: string;
    id?: number;
}

interface ReportItem {
    id: string;
    kind: 'font' | 'file';
    font_id: number | null;
    name: string;
    family_name: string | null;
    preview_text: string | null;
    type: string | null;
    path: string;
    url: string | null;
    size: number;
    created_at: string | null;
    is_active: boolean;
    converted: boolean;
    used_by: Usage[];
    note: Note | null;
    deletes_file: boolean;
}

interface IdenticalGroup {
    key: string;
    internal_name: string | null;
    version: string | null;
    size: number;
    original: ReportItem;
    reason: Reason;
    copies: ReportItem[];
}

interface VersionItem {
    id: string;
    recommended: boolean;
    internal_name: string | null;
    version: string | null;
    size: number;
    original: ReportItem;
    files: string[];
    used_by: Usage[];
    font_ids: number[];
}

interface VersionGroup {
    key: string;
    internal_name: string | null;
    items: VersionItem[];
}

interface Report {
    identical: IdenticalGroup[];
    versions: VersionGroup[];
    summary: {
        fonts: number;
        files: number;
        identical_groups: number;
        version_groups: number;
        removable_fonts: number;
        removable_files: number;
        reclaimable_bytes: number;
    };
}

interface Props {
    report: Report;
    auth: { user: AuthUser };
}

const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
};

const formatDate = (value: string | null) => (value ? new Date(value).toLocaleDateString() : '—');

const usageText = (usage: Usage[], t: Translate) =>
    usage
        .map(({ language, role }) => {
            const roleLabel = { body: t('font_role_body', 'body'), headings: t('font_role_headings', 'headings'), ui: t('font_role_ui', 'UI') }[role];
            return `${language} (${roleLabel})`;
        })
        .join(', ');

const reasonText = (reason: Reason, t: Translate) => {
    switch (reason.code) {
        case 'name_match':
            return t('duplicate_reason_name_match', 'Its file name matches the name stored inside the font (:name).', { name: reason.name ?? '' });
        case 'registered_first':
            return t('duplicate_reason_registered_first', 'Registered first (font #:id).', { id: String(reason.id) });
        case 'earliest_active':
            return t('duplicate_reason_earliest_active', 'Earliest active record (font #:id is inactive).', { id: String(reason.id) });
        default:
            return t('duplicate_reason_oldest_file', 'Oldest copy of the file on disk.');
    }
};

const noteText = (note: Note, t: Translate) => {
    switch (note.code) {
        case 'registered_again':
            return t('duplicate_note_registered_again', 'Registered again for the same file');
        case 'copied_file':
            return t('duplicate_note_copied_file', 'Points to a copied file');
        default:
            return t('duplicate_note_unregistered_copy', 'Unregistered copy of :name', { name: note.name ?? '' });
    }
};

/** Renders sample text in the actual font file so originals and copies can be compared by eye. */
function FontSample({ url, id, text }: { url: string | null; id: string; text: string | null }) {
    const { t } = useTranslation();
    const family = useMemo(() => `dup-preview-${id.replace(/[^a-z0-9]/gi, '-')}`, [id]);
    const [ready, setReady] = useState(false);

    useEffect(() => {
        if (!url) return;
        const face = new FontFace(family, `url("${url}")`);
        face.load()
            .then((loaded) => {
                document.fonts.add(loaded);
                setReady(true);
            })
            .catch(() => setReady(false));
    }, [url, family]);

    if (!url) return null;

    return (
        <p dir="auto" className="text-lg leading-relaxed text-foreground truncate" style={{ fontFamily: ready ? `'${family}'` : undefined }}>
            {text || t('font_duplicate_sample_text', 'سنڌي ٻولي جو نمونو - Aa Bb 123')}
        </p>
    );
}

function ItemDetails({ item }: { item: ReportItem }) {
    const { t } = useTranslation();

    return (
        <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium text-foreground">{item.name}</span>
                {item.kind === 'font' ? (
                    <Badge variant="outline" className="text-xs">{t('font_record', 'Font record')} #{item.font_id}</Badge>
                ) : (
                    <Badge variant="outline" className="text-xs border-amber-300 text-amber-700">{t('unregistered_file', 'Unregistered file')}</Badge>
                )}
                {item.kind === 'font' && !item.is_active && <Badge variant="secondary" className="text-xs">{t('inactive', 'Inactive')}</Badge>}
                {item.converted && <Badge variant="secondary" className="text-xs">{t('converted', 'Converted')}</Badge>}
            </div>
            <p className="text-xs text-muted-foreground break-all">
                {item.path} · {formatBytes(item.size)} · {t('added', 'Added')} {formatDate(item.created_at)}
            </p>
            {item.used_by.length > 0 && (
                <p className="text-xs text-blue-700 dark:text-blue-400">
                    {t('used_by', 'Used by')}: {usageText(item.used_by, t)}
                </p>
            )}
            {item.note && <p className="text-xs text-muted-foreground">{noteText(item.note, t)}</p>}
            <FontSample url={item.url} id={item.id} text={item.preview_text} />
        </div>
    );
}

export default function FontDuplicates({ report, auth }: Props) {
    const { t } = useTranslation();
    const [selected, setSelected] = useState<Set<string>>(() => new Set(report.identical.flatMap((group) => group.copies.map((copy) => copy.id))));
    const [confirmIds, setConfirmIds] = useState<string[] | null>(null);
    const [processing, setProcessing] = useState(false);
    // Keeps the count steady while the dialog animates closed.
    const confirmCount = useRef(0);
    if (confirmIds) confirmCount.current = confirmIds.length;

    // A fresh report after deleting: select all remaining identical copies again.
    useEffect(() => {
        setSelected(new Set(report.identical.flatMap((group) => group.copies.map((copy) => copy.id))));
    }, [report]);

    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('dashboard', 'Dashboard'), href: route('admin.dashboard') },
        { title: t('fonts', 'Fonts'), href: route('admin.fonts.index') },
        { title: t('duplicate_fonts', 'Duplicate Fonts'), href: route('admin.fonts.duplicates') },
    ];

    const toggle = (id: string) =>
        setSelected((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });

    const deleteIds = async (ids: string[]) => {
        setProcessing(true);
        try {
            const { data } = await axios.post(route('admin.fonts.duplicates.delete'), { ids });
            toast.success(
                t('duplicates_deleted', 'Deleted :fonts font record(s) and :files file(s).', { fonts: String(data.fonts), files: String(data.files) }) +
                    (data.reassigned > 0
                        ? ' ' + t('duplicates_reassigned', ':count language font setting(s) moved to the kept font.', { count: String(data.reassigned) })
                        : ''),
            );
            router.reload({ only: ['report'] });
        } catch (error) {
            const message = axios.isAxiosError(error) ? error.response?.data?.message : null;
            toast.error(message || t('duplicates_delete_failed', 'Could not delete the selected duplicates.'));
        } finally {
            setProcessing(false);
            setConfirmIds(null);
        }
    };

    const { summary } = report;
    const selectedIds = [...selected];
    const nothingFound = report.identical.length === 0 && report.versions.length === 0;

    const stats = [
        { label: t('fonts_in_library', 'Fonts in library'), value: summary.fonts, icon: Type },
        { label: t('font_files_scanned', 'Font files scanned'), value: summary.files, icon: FolderOpen },
        { label: t('identical_groups', 'Identical copies found'), value: summary.identical_groups, icon: CopyX },
        { label: t('older_versions', 'Fonts with older versions'), value: summary.version_groups, icon: Layers },
        { label: t('reclaimable_space', 'Space you can free'), value: formatBytes(summary.reclaimable_bytes), icon: HardDrive },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
            <Head title={t('duplicate_fonts', 'Duplicate Fonts')} />

            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3 py-4 px-2">
                    <div>
                        <h1 className="text-lg md:text-2xl font-bold text-foreground">{t('duplicate_fonts', 'Duplicate Fonts')}</h1>
                        <p className="text-sm text-muted-foreground">
                            {t('duplicate_fonts_description', 'Fonts registered more than once or copied under another name, and older versions of the same font.')}
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <Button variant="outline" asChild>
                            <Link href={route('admin.fonts.index')}>
                                <ArrowLeft className="h-4 w-4 me-2" />
                                {t('back_to_fonts', 'Back to Fonts')}
                            </Link>
                        </Button>
                        {report.identical.length > 0 && (
                            <Button variant="destructive" disabled={selectedIds.length === 0 || processing} onClick={() => setConfirmIds(selectedIds)}>
                                <Trash2 className="h-4 w-4 me-2" />
                                {t('delete_selected', 'Delete selected')} ({selectedIds.length})
                            </Button>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                    {stats.map(({ label, value, icon: Icon }) => (
                        <Card key={label}>
                            <CardContent className="p-4">
                                <Icon className="h-4 w-4 text-muted-foreground mb-2" />
                                <div className="text-2xl font-bold">{value}</div>
                                <div className="text-xs text-muted-foreground">{label}</div>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                {nothingFound && (
                    <Card>
                        <CardContent className="py-12 text-center text-muted-foreground">
                            {t('no_duplicate_fonts', 'No duplicate fonts found. Every font file is unique.')}
                        </CardContent>
                    </Card>
                )}

                {report.identical.length > 0 && (
                    <section className="space-y-4">
                        <div className="px-2">
                            <h2 className="text-lg font-semibold">{t('identical_copies', 'Identical copies')}</h2>
                            <p className="text-sm text-muted-foreground">
                                {t('identical_copies_help', 'These files are byte-for-byte the same. The original is kept; copies are safe to delete. Languages using a deleted copy are switched to the original.')}
                            </p>
                        </div>

                        {report.identical.map((group) => (
                            <Card key={group.key}>
                                <CardHeader className="pb-3">
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div>
                                            <CardTitle className="text-base">{group.internal_name || group.original.name}</CardTitle>
                                            <CardDescription>
                                                {group.version && <>{group.version} · </>}
                                                {formatBytes(group.size)} · {group.copies.length} {group.copies.length === 1 ? t('copy_lower', 'copy') : t('copies', 'copies')}
                                            </CardDescription>
                                        </div>
                                        <Button size="sm" variant="outline" disabled={processing} onClick={() => setConfirmIds(group.copies.map((copy) => copy.id))}>
                                            <Trash2 className="h-4 w-4 me-1" />
                                            {t('delete_copies', 'Delete copies')}
                                        </Button>
                                    </div>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    <div className="rounded-lg border border-green-200 bg-green-50/60 dark:bg-green-950/20 dark:border-green-900 p-3">
                                        <div className="flex items-center gap-2 mb-2">
                                            <Badge className="bg-green-600 hover:bg-green-600">
                                                <Crown className="h-3 w-3 me-1" />
                                                {t('original', 'Original')}
                                            </Badge>
                                            <span className="text-xs text-green-800 dark:text-green-400">{reasonText(group.reason, t)}</span>
                                        </div>
                                        <ItemDetails item={group.original} />
                                    </div>

                                    {group.copies.map((copy) => (
                                        <label key={copy.id} className="flex gap-3 rounded-lg border p-3 cursor-pointer hover:bg-muted/50">
                                            <Checkbox checked={selected.has(copy.id)} onCheckedChange={() => toggle(copy.id)} className="mt-1" />
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 mb-2">
                                                    <Badge variant="destructive">{t('copy', 'Copy')}</Badge>
                                                    <span className="text-xs text-muted-foreground">
                                                        {copy.kind === 'font'
                                                            ? copy.deletes_file
                                                                ? t('deletes_record_and_file', 'Deletes the font record and its copied file')
                                                                : t('deletes_record_only', 'Deletes the font record only (the file belongs to the original)')
                                                            : t('deletes_file_only', 'Deletes the file from disk')}
                                                    </span>
                                                </div>
                                                <ItemDetails item={copy} />
                                            </div>
                                        </label>
                                    ))}
                                </CardContent>
                            </Card>
                        ))}
                    </section>
                )}

                {report.versions.length > 0 && (
                    <section className="space-y-4">
                        <div className="px-2">
                            <h2 className="text-lg font-semibold flex items-center gap-2">
                                <FileWarning className="h-5 w-5 text-amber-600" />
                                {t('other_versions', 'Other versions of the same font')}
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                {t('other_versions_help', 'These files carry the same font name inside but are different versions. Review them; the newest is recommended.')}
                            </p>
                        </div>

                        {report.versions.map((group) => (
                            <Card key={group.key}>
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-base">{group.internal_name}</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    {group.items.map((item) => (
                                        <div
                                            key={item.id}
                                            className={`flex flex-wrap items-start justify-between gap-3 rounded-lg border p-3 ${item.recommended ? 'border-green-200 bg-green-50/60 dark:bg-green-950/20 dark:border-green-900' : ''}`}
                                        >
                                            <div className="flex-1 min-w-0">
                                                <div className="flex flex-wrap items-center gap-2 mb-2">
                                                    {item.recommended ? (
                                                        <Badge className="bg-green-600 hover:bg-green-600">{t('recommended_newest', 'Keep · newest')}</Badge>
                                                    ) : (
                                                        <Badge variant="secondary">{t('older_version', 'Older version')}</Badge>
                                                    )}
                                                    <span className="text-xs text-muted-foreground">{item.version}</span>
                                                    {item.files.length > 1 && (
                                                        <span className="text-xs text-muted-foreground">· {item.files.length} {t('identical_files', 'identical files')}</span>
                                                    )}
                                                </div>
                                                <ItemDetails item={item.original} />
                                            </div>
                                            {!item.recommended && (
                                                <Button size="sm" variant="outline" disabled={processing} onClick={() => setConfirmIds([item.id])}>
                                                    <Trash2 className="h-4 w-4 me-1" />
                                                    {t('delete_this_version', 'Delete this version')}
                                                </Button>
                                            )}
                                        </div>
                                    ))}
                                </CardContent>
                            </Card>
                        ))}
                    </section>
                )}
            </div>

            <AlertDialog open={confirmIds !== null} onOpenChange={(open) => !open && !processing && setConfirmIds(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{t('delete_duplicates_title', 'Delete duplicate fonts?')}</AlertDialogTitle>
                        <AlertDialogDescription>
                            {t(
                                'delete_duplicates_description',
                                'The selected items will be permanently deleted, including their files where noted. Languages that use them will switch to the font that is kept. This cannot be undone.',
                            )}
                            <span className="block mt-2 font-medium">{confirmCount.current} {t('items_selected', 'item(s) selected')}</span>
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={processing}>{t('cancel', 'Cancel')}</AlertDialogCancel>
                        <AlertDialogAction
                            className="bg-red-600 hover:bg-red-700"
                            disabled={processing}
                            onClick={(event) => {
                                event.preventDefault();
                                if (confirmIds) deleteIds(confirmIds);
                            }}
                        >
                            {processing ? t('deleting', 'Deleting...') : t('delete', 'Delete')}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </AppLayout>
    );
}
