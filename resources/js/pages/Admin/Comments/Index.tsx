import React, { useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import {
    MessageSquare, Check, X, AlertTriangle, Trash2,
    Pin, PinOff, Search, ChevronLeft, ChevronRight,
    Filter, MoreHorizontal, Reply as ReplyIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import CmsDateTimePicker from '@/components/CmsDateTimePicker';
import { toast } from 'sonner';
import { route } from 'ziggy-js';
import { useConfirmDialog } from '@/components/confirm-dialog';
import { useTranslation } from '@/contexts/LanguageContext';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface ContentType {
    id: number;
    name: string;
    api_id: string;
}

interface Comment {
    id: number;
    content_type: ContentType | null;
    entry_id: number;
    parent_id: number | null;
    author_name: string | null;
    author_email: string | null;
    author_website: string | null;
    user: { id: number; name: string } | null;
    body: string;
    status: 'pending' | 'approved' | 'rejected' | 'spam';
    is_pinned: boolean;
    likes_count: number;
    approved_by: { id: number; name: string } | null;
    approved_at: string | null;
    rejected_by: { id: number; name: string } | null;
    rejected_at: string | null;
    rejection_reason: string | null;
    ip_address: string | null;
    spam_score: number;
    created_at: string;
}

interface Paginator {
    data: Comment[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
}

interface Props {
    comments: Paginator;
    tabCounts: Record<string, number>;
    contentTypes: ContentType[];
    filters: Record<string, string>;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const STATUS_CONFIG = {
    pending:  { label: 'Pending',  color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300' },
    approved: { label: 'Approved', color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' },
    rejected: { label: 'Rejected', color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300' },
    spam:     { label: 'Spam',     color: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400' },
} as const;

const TABS = [
    { key: 'all',      label: 'All' },
    { key: 'pending',  label: 'Pending' },
    { key: 'approved', label: 'Approved' },
    { key: 'rejected', label: 'Rejected' },
    { key: 'spam',     label: 'Spam' },
];

function formatDate(str: string) {
    return new Date(str).toLocaleDateString('en-GB', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
    });
}

/**
 * Re-order a flat comment list so replies appear directly beneath their parent,
 * each carrying a `depth` for indentation purposes.
 */
function nestComments(flat: Comment[]): Array<Comment & { depth: number }> {
    const map = new Map<number, Comment[]>();
    const roots: Comment[] = [];

    flat.forEach(c => {
        if (c.parent_id) {
            const siblings = map.get(c.parent_id) ?? [];
            siblings.push(c);
            map.set(c.parent_id, siblings);
        } else {
            roots.push(c);
        }
    });

    const result: Array<Comment & { depth: number }> = [];
    function walk(comment: Comment, depth: number) {
        result.push({ ...comment, depth });
        (map.get(comment.id) ?? []).forEach(child => walk(child, depth + 1));
    }
    // Walk roots; orphan replies (parent not on this page) go last at depth 1
    roots.forEach(r => walk(r, 0));
    flat.forEach(c => {
        if (c.parent_id && !result.find(r => r.id === c.id)) {
            result.push({ ...c, depth: 1 });
        }
    });
    return result;
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------
export default function CommentsIndex({ comments, tabCounts, contentTypes, filters }: Props) {
    const { t } = useTranslation();
    const { confirm: confirmDialog } = useConfirmDialog();
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Dashboard', href: route('admin.dashboard') },
        { title: 'Comments', href: route('admin.comments.index') },
    ];

    const [selected, setSelected]           = useState<number[]>([]);
    const [rejectModal, setRejectModal]     = useState<{ open: boolean; id: number | null; bulk: boolean }>({ open: false, id: null, bulk: false });
    const [rejectReason, setRejectReason]   = useState('');
    const [replyModal, setReplyModal]       = useState<{ open: boolean; comment: Comment | null }>({ open: false, comment: null });
    const [replyBody, setReplyBody]         = useState('');
    const [search, setSearch]               = useState(filters.search ?? '');
    const [fromDate, setFromDate]           = useState<Date | null>(filters.from ? new Date(filters.from) : null);
    const [toDate, setToDate]               = useState<Date | null>(filters.to ? new Date(filters.to) : null);
    const [processing, setProcessing]       = useState(false);

    const flash = (usePage().props as any).flash ?? {};

    // -----------------------------------------------------------------------
    // Navigation / filters
    // -----------------------------------------------------------------------
    function applyFilter(patch: Record<string, string>) {
        router.get(route('admin.comments.index'), { ...filters, ...patch, page: '1' }, { preserveState: true, replace: true });
    }

    function handleSearch(e: React.FormEvent) {
        e.preventDefault();
        applyFilter({ search });
    }

    // -----------------------------------------------------------------------
    // Row selection
    // -----------------------------------------------------------------------
    function toggleAll(checked: boolean) {
        setSelected(checked ? comments.data.map(c => c.id) : []);
    }

    function toggleOne(id: number, checked: boolean) {
        setSelected(prev => checked ? [...prev, id] : prev.filter(x => x !== id));
    }

    // -----------------------------------------------------------------------
    // Single actions
    // -----------------------------------------------------------------------
    function doAction(method: 'patch' | 'delete', url: string, data?: Record<string, unknown>) {
        setProcessing(true);
        router[method](url, data ?? {}, {
            preserveState: true,
            onSuccess: () => { setSelected([]); setProcessing(false); },
            onError: () => { toast.error('Action failed.'); setProcessing(false); },
        });
    }

    function handleApprove(id: number) {
        doAction('patch', route('admin.comments.approve', id));
    }

    function handleSpam(id: number) {
        doAction('patch', route('admin.comments.spam', id));
    }

    function handlePin(id: number) {
        doAction('patch', route('admin.comments.pin', id));
    }

    async function handleDelete(id: number) {
        if (!(await confirmDialog({ description: t('admin.dialogs.delete_comment', 'Delete this comment permanently?'), destructive: true }))) return;
        doAction('delete', route('admin.comments.destroy', id));
    }

    function openRejectModal(id: number) {
        setRejectReason('');
        setRejectModal({ open: true, id, bulk: false });
    }

    function submitReject() {
        if (rejectModal.bulk) {
            bulk('reject');
        } else if (rejectModal.id) {
            doAction('patch', route('admin.comments.reject', rejectModal.id), { reason: rejectReason });
        }
        setRejectModal({ open: false, id: null, bulk: false });
    }

    function openReplyModal(comment: Comment) {
        setReplyBody('');
        setReplyModal({ open: true, comment });
    }

    function submitReply() {
        if (!replyModal.comment || !replyBody.trim()) return;
        setProcessing(true);
        router.post(route('admin.comments.reply', replyModal.comment.id), { body: replyBody }, {
            preserveState: true,
            onSuccess: () => { setReplyModal({ open: false, comment: null }); setReplyBody(''); setProcessing(false); },
            onError: () => { toast.error('Failed to post reply.'); setProcessing(false); },
        });
    }

    // -----------------------------------------------------------------------
    // Bulk actions
    // -----------------------------------------------------------------------
    async function bulk(action: string) {
        if (!selected.length) return;
        if (action === 'reject') {
            setRejectReason('');
            setRejectModal({ open: true, id: null, bulk: true });
            return;
        }
        if (action === 'delete' && !(await confirmDialog({ description: t('admin.dialogs.delete_comments', 'Delete :count comment(s)?', { count: String(selected.length) }), destructive: true }))) return;

        setProcessing(true);
        router.post(route('admin.comments.bulk'), { action, ids: selected }, {
            preserveState: true,
            onSuccess: () => { setSelected([]); setProcessing(false); },
            onError: () => { toast.error('Bulk action failed.'); setProcessing(false); },
        });
    }

    function submitBulkReject() {
        setProcessing(true);
        router.post(route('admin.comments.bulk'), { action: 'reject', ids: selected, reason: rejectReason }, {
            preserveState: true,
            onSuccess: () => { setSelected([]); setProcessing(false); },
            onError: () => { toast.error('Bulk action failed.'); setProcessing(false); },
        });
        setRejectModal({ open: false, id: null, bulk: false });
    }

    // -----------------------------------------------------------------------
    // Render
    // -----------------------------------------------------------------------
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Comments" />

            <div className="space-y-5">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                            <MessageSquare className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold">Comments</h1>
                            <p className="text-xs text-muted-foreground">{tabCounts.all} total</p>
                        </div>
                    </div>
                </div>

                {/* Flash success */}
                {flash.success && (
                    <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-2.5 text-sm text-green-800 dark:border-green-800 dark:bg-green-900/20 dark:text-green-300">
                        {flash.success}
                    </div>
                )}

                {/* Tabs */}
                <div className="flex items-center gap-1 border-b">
                    {TABS.map(tab => (
                        <button
                            key={tab.key}
                            onClick={() => applyFilter({ tab: tab.key })}
                            className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
                                (filters.tab ?? 'all') === tab.key
                                    ? 'border-primary text-primary'
                                    : 'border-transparent text-muted-foreground hover:text-foreground'
                            }`}
                        >
                            {tab.label}
                            <span className={`rounded-full px-1.5 py-0.5 text-xs font-semibold ${
                                (filters.tab ?? 'all') === tab.key ? 'bg-primary/15' : 'bg-muted'
                            }`}>
                                {tabCounts[tab.key] ?? 0}
                            </span>
                        </button>
                    ))}
                </div>

                {/* Filters row */}
                <div className="flex items-center gap-2 flex-nowrap overflow-x-auto">
                    <form onSubmit={handleSearch} className="flex items-center gap-2 shrink-0">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                            <Input
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                                placeholder="Search comments…"
                                className="pl-9 h-9 w-52"
                            />
                        </div>
                        <Button type="submit" size="sm" variant="outline" className="shrink-0">Search</Button>
                    </form>

                    <Select
                        value={filters.content_type_id ?? 'all'}
                        onValueChange={v => applyFilter({ content_type_id: v === 'all' ? '' : v })}
                    >
                        <SelectTrigger className="h-9 w-56 shrink-0">
                            <Filter className="mr-2 h-3.5 w-3.5 text-muted-foreground shrink-0" />
                            <SelectValue placeholder="All content types" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All content types</SelectItem>
                            {contentTypes.map(ct => (
                                <SelectItem key={ct.id} value={String(ct.id)}>{ct.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <div className="flex items-center gap-1.5 shrink-0">
                        <CmsDateTimePicker
                            value={fromDate}
                            onChange={date => {
                                setFromDate(date);
                                applyFilter({ from: date ? date.toISOString().slice(0, 10) : '' });
                            }}
                            placeholder="From date"
                            className="h-9 w-44"
                        />
                        <span className="text-muted-foreground text-sm">–</span>
                        <CmsDateTimePicker
                            value={toDate}
                            onChange={date => {
                                setToDate(date);
                                applyFilter({ to: date ? date.toISOString().slice(0, 10) : '' });
                            }}
                            placeholder="To date"
                            className="h-9 w-44"
                        />
                    </div>

                    {(filters.search || filters.content_type_id || filters.from || filters.to) && (
                        <Button variant="ghost" size="sm" className="shrink-0" onClick={() => { setSearch(''); setFromDate(null); setToDate(null); applyFilter({ search: '', content_type_id: '', from: '', to: '' }); }}>
                            Clear filters
                        </Button>
                    )}
                </div>

                {/* Bulk toolbar */}
                {selected.length > 0 && (
                    <div className="flex items-center gap-3 rounded-lg border bg-muted/50 px-4 py-2.5">
                        <span className="text-sm font-medium">{selected.length} selected</span>
                        <div className="flex items-center gap-2 ml-2">
                            <Button size="sm" variant="outline" className="h-8 text-green-700 border-green-300" onClick={() => bulk('approve')} disabled={processing}>
                                <Check className="mr-1.5 h-3.5 w-3.5" /> Approve
                            </Button>
                            <Button size="sm" variant="outline" className="h-8 text-red-700 border-red-300" onClick={() => bulk('reject')} disabled={processing}>
                                <X className="mr-1.5 h-3.5 w-3.5" /> Reject
                            </Button>
                            <Button size="sm" variant="outline" className="h-8 text-gray-600 border-gray-300" onClick={() => bulk('spam')} disabled={processing}>
                                <AlertTriangle className="mr-1.5 h-3.5 w-3.5" /> Spam
                            </Button>
                            <Button size="sm" variant="destructive" className="h-8" onClick={() => bulk('delete')} disabled={processing}>
                                <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Delete
                            </Button>
                        </div>
                    </div>
                )}

                {/* Table */}
                <div className="rounded-xl border bg-background shadow-sm overflow-hidden">
                    <table className="w-full text-sm">
                        <thead className="bg-muted/40 border-b">
                            <tr>
                                <th className="w-10 px-4 py-3">
                                    <Checkbox
                                        checked={selected.length === comments.data.length && comments.data.length > 0}
                                        onCheckedChange={checked => toggleAll(!!checked)}
                                    />
                                </th>
                                <th className="px-4 py-3 text-left font-semibold text-xs uppercase tracking-wide text-muted-foreground">Author</th>
                                <th className="px-4 py-3 text-left font-semibold text-xs uppercase tracking-wide text-muted-foreground">Comment</th>
                                <th className="px-4 py-3 text-left font-semibold text-xs uppercase tracking-wide text-muted-foreground">Content</th>
                                <th className="px-4 py-3 text-left font-semibold text-xs uppercase tracking-wide text-muted-foreground">Status</th>
                                <th className="px-4 py-3 text-left font-semibold text-xs uppercase tracking-wide text-muted-foreground">Date</th>
                                <th className="w-20 px-4 py-3"></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {comments.data.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">
                                        No comments found.
                                    </td>
                                </tr>
                            ) : nestComments(comments.data).map(comment => (
                                <CommentRow
                                    key={comment.id}
                                    comment={comment}
                                    depth={comment.depth}
                                    isSelected={selected.includes(comment.id)}
                                    onSelect={checked => toggleOne(comment.id, checked)}
                                    onApprove={() => handleApprove(comment.id)}
                                    onReject={() => openRejectModal(comment.id)}
                                    onSpam={() => handleSpam(comment.id)}
                                    onPin={() => handlePin(comment.id)}
                                    onReply={() => openReplyModal(comment)}
                                    onDelete={() => handleDelete(comment.id)}
                                    processing={processing}
                                />
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {comments.last_page > 1 && (
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-muted-foreground">
                            Showing {comments.from ?? 0}–{comments.to ?? 0} of {comments.total}
                        </p>
                        <div className="flex items-center gap-1">
                            <Button
                                variant="outline" size="icon" className="h-8 w-8"
                                disabled={comments.current_page <= 1}
                                onClick={() => applyFilter({ page: String(comments.current_page - 1) })}
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </Button>
                            <span className="px-3 text-sm">{comments.current_page} / {comments.last_page}</span>
                            <Button
                                variant="outline" size="icon" className="h-8 w-8"
                                disabled={comments.current_page >= comments.last_page}
                                onClick={() => applyFilter({ page: String(comments.current_page + 1) })}
                            >
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                )}
            </div>

            {/* Reject Modal */}
            <Dialog open={rejectModal.open} onOpenChange={open => setRejectModal(prev => ({ ...prev, open }))}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Reject Comment{rejectModal.bulk ? `s (${selected.length})` : ''}</DialogTitle>
                    </DialogHeader>
                    <div className="py-2">
                        <label className="text-sm font-medium text-muted-foreground block mb-1.5">
                            Reason <span className="font-normal">(optional)</span>
                        </label>
                        <textarea
                            value={rejectReason}
                            onChange={e => setRejectReason(e.target.value)}
                            rows={3}
                            maxLength={500}
                            placeholder="e.g. Inappropriate language, off-topic…"
                            className="w-full rounded-md border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                        />
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setRejectModal({ open: false, id: null, bulk: false })}>Cancel</Button>
                        <Button variant="destructive" onClick={rejectModal.bulk ? submitBulkReject : submitReject}>
                            Reject
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Reply Modal */}
            <Dialog open={replyModal.open} onOpenChange={open => setReplyModal(prev => ({ ...prev, open }))}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Reply to Comment</DialogTitle>
                    </DialogHeader>
                    {replyModal.comment && (
                        <div className="rounded-lg border bg-muted/40 px-3 py-2 text-sm text-muted-foreground mb-1">
                            <span className="font-semibold text-foreground">{replyModal.comment.user?.name ?? replyModal.comment.author_name}</span>
                            {': '}
                            <span className="line-clamp-2">{replyModal.comment.body}</span>
                        </div>
                    )}
                    <div className="py-1">
                        <textarea
                            value={replyBody}
                            onChange={e => setReplyBody(e.target.value)}
                            rows={4}
                            maxLength={2000}
                            placeholder="Write your reply…"
                            autoFocus
                            className="w-full rounded-md border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                        />
                        <p className="text-right text-[10px] text-muted-foreground mt-1">{replyBody.length}/2000</p>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setReplyModal({ open: false, comment: null })}>Cancel</Button>
                        <Button onClick={submitReply} disabled={processing || !replyBody.trim()}>
                            <ReplyIcon className="mr-1.5 h-3.5 w-3.5" /> Post Reply
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}

// ---------------------------------------------------------------------------
// Row sub-component
// ---------------------------------------------------------------------------
interface RowProps {
    comment: Comment;
    depth: number;
    isSelected: boolean;
    onSelect: (checked: boolean) => void;
    onApprove: () => void;
    onReject: () => void;
    onSpam: () => void;
    onPin: () => void;
    onReply: () => void;
    onDelete: () => void;
    processing: boolean;
}

function CommentRow({ comment, depth, isSelected, onSelect, onApprove, onReject, onSpam, onPin, onReply, onDelete, processing }: RowProps) {
    const cfg = STATUS_CONFIG[comment.status];
    const displayName = comment.user?.name ?? comment.author_name ?? 'Anonymous';

    return (
        <tr className={`transition-colors hover:bg-muted/30 ${isSelected ? 'bg-primary/5' : ''} ${depth > 0 ? 'bg-muted/20' : ''}`}>
            <td className="px-4 py-3">
                <Checkbox checked={isSelected} onCheckedChange={checked => onSelect(!!checked)} />
            </td>
            <td className="px-4 py-3" style={{ paddingLeft: depth > 0 ? `${depth * 24 + 16}px` : undefined }}>
                {depth > 0 && <span className="inline-block mr-1.5 text-muted-foreground text-xs">↩</span>}
                <div className="font-medium truncate max-w-[140px]">{displayName}</div>
                {comment.author_email && (
                    <div className="text-xs text-muted-foreground truncate max-w-[140px]">{comment.author_email}</div>
                )}
                {comment.is_pinned && (
                    <span className="inline-flex items-center gap-0.5 text-xs text-amber-600 mt-0.5">
                        <Pin className="h-3 w-3" /> Pinned
                    </span>
                )}
            </td>
            <td className="px-4 py-3">
                <p className="line-clamp-2 max-w-xs text-sm text-foreground/80">{comment.body}</p>
                {comment.parent_id && (
                    <span className="text-xs text-muted-foreground">↩ Reply to #{comment.parent_id}</span>
                )}
                {comment.rejection_reason && (
                    <p className="text-xs text-red-600 mt-0.5 italic">Reason: {comment.rejection_reason}</p>
                )}
            </td>
            <td className="px-4 py-3">
                <div className="text-xs">
                    <span className="font-medium">{comment.content_type?.name ?? '—'}</span>
                    <span className="text-muted-foreground ml-1">#{comment.entry_id}</span>
                </div>
            </td>
            <td className="px-4 py-3">
                <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${cfg.color}`}>
                    {cfg.label}
                </span>
            </td>
            <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                {formatDate(comment.created_at)}
            </td>
            <td className="px-4 py-3">
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-7 w-7" disabled={processing}>
                            <MoreHorizontal className="h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44">
                        {comment.status !== 'approved' && (
                            <DropdownMenuItem onClick={onApprove} className="text-green-700 focus:text-green-700">
                                <Check className="mr-2 h-3.5 w-3.5" /> Approve
                            </DropdownMenuItem>
                        )}
                        {comment.status !== 'rejected' && (
                            <DropdownMenuItem onClick={onReject} className="text-red-600 focus:text-red-600">
                                <X className="mr-2 h-3.5 w-3.5" /> Reject
                            </DropdownMenuItem>
                        )}
                        {comment.status !== 'spam' && (
                            <DropdownMenuItem onClick={onSpam} className="text-orange-600 focus:text-orange-600">
                                <AlertTriangle className="mr-2 h-3.5 w-3.5" /> Mark as Spam
                            </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={onReply}>
                            <ReplyIcon className="mr-2 h-3.5 w-3.5" /> Reply
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={onPin}>
                            {comment.is_pinned
                                ? <><PinOff className="mr-2 h-3.5 w-3.5" /> Unpin</>
                                : <><Pin className="mr-2 h-3.5 w-3.5" /> Pin</>
                            }
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={onDelete} className="text-destructive focus:text-destructive">
                            <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </td>
        </tr>
    );
}
