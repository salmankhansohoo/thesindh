import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { usePage } from '@inertiajs/react';
import { type SharedData } from '@/types';
import { MessageSquare, ThumbsUp, Reply, ChevronDown, Loader2, Send, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getTranslation } from '@/utils/translation';
import { cn } from '@/lib/utils';
import { AnimatePresence, motion } from 'framer-motion';
import { commentFormRules, type CommentFormField } from '@/lib/validation';
import { useValidatedForm } from '@/hooks/useValidatedForm';
import FormFieldError from '@/components/Validation/FormFieldError';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export interface Comment {
    id: number;
    author_name: string;
    author_website?: string;
    body: string;
    likes_count: number;
    is_pinned: boolean;
    created_at: string;
    edited_at: string | null;
    replies: Comment[];
}

interface CommentSectionProps {
    contentTypeId: number;
    entryId: number;
    allowComments?: boolean;
}

type CommentLabels = {
    title: string;
    empty: string;
    leaveComment: string;
    yourName: string;
    email: string;
    website: string;
    nameCompact: string;
    emailCompact: string;
    placeholder: string;
    postComment: string;
    reply: string;
    cancel: string;
    loadMore: string;
    commentingAs: string;
    submitted: string;
    submitFailed: string;
    fetchFailed: string;
    pinned: string;
    edited: string;
    hideReplies: string;
    showReplies: string;
    justNow: string;
    minutesAgo: string;
    hoursAgo: string;
    daysAgo: string;
};

function useCommentLabels(): CommentLabels {
    const { translations } = usePage<SharedData>().props;
    const t = (key: string, fallback: string) =>
        getTranslation(translations?.frontend, `comments.${key}`, fallback);

    return {
        title: t('title', 'Comments'),
        empty: t('empty', 'No comments yet. Be the first to comment!'),
        leaveComment: t('leave_comment', 'Leave a Comment'),
        yourName: t('your_name', 'Your name *'),
        email: t('email', 'Email address *'),
        website: t('website', 'Website (optional)'),
        nameCompact: t('name_compact', 'Name *'),
        emailCompact: t('email_compact', 'Email *'),
        placeholder: t('placeholder', 'Write your comment…'),
        postComment: t('post_comment', 'Post Comment'),
        reply: t('reply', 'Reply'),
        cancel: t('cancel', 'Cancel'),
        loadMore: t('load_more', 'Load more comments'),
        commentingAs: t('commenting_as', 'Commenting as'),
        submitted: t('submitted', 'Comment submitted! It will appear after moderation.'),
        submitFailed: t('submit_failed', 'Failed to submit. Please try again.'),
        fetchFailed: t('fetch_failed', 'Failed to load comments.'),
        pinned: t('pinned', 'Pinned'),
        edited: t('edited', 'edited'),
        hideReplies: t('hide_replies', 'Hide'),
        showReplies: t('show_replies', 'Show :count replies'),
        justNow: t('just_now', 'just now'),
        minutesAgo: t('minutes_ago', ':count m ago'),
        hoursAgo: t('hours_ago', ':count h ago'),
        daysAgo: t('days_ago', ':count d ago'),
    };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function timeAgo(iso: string, labels: CommentLabels): string {
    const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
    if (diff < 60) return labels.justNow;
    if (diff < 3600) return labels.minutesAgo.replace(':count', String(Math.floor(diff / 60)));
    if (diff < 86400) return labels.hoursAgo.replace(':count', String(Math.floor(diff / 3600)));
    if (diff < 604800) return labels.daysAgo.replace(':count', String(Math.floor(diff / 86400)));
    return new Date(iso).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' });
}

const LIKED_KEY = (id: number) => `comment_liked_${id}`;

// ---------------------------------------------------------------------------
// CommentForm
// ---------------------------------------------------------------------------
interface CommentFormProps {
    contentTypeId: number;
    entryId: number;
    parentId?: number;
    labels: CommentLabels;
    onSubmitted?: () => void;
    onCancel?: () => void;
    compact?: boolean;
}

function CommentForm({ contentTypeId, entryId, parentId, labels, onSubmitted, onCancel, compact }: CommentFormProps) {
    const { auth, translations } = usePage<SharedData>().props;
    const authUser = auth?.user;

    const rules = useMemo(() => commentFormRules(!authUser), [authUser]);

    const form = useValidatedForm<CommentFormField>({
        initialValues: {
            author_name: authUser?.name ?? '',
            author_email: authUser?.email ?? '',
            author_website: '',
            body: '',
        },
        rules,
        translations: translations?.frontend as Record<string, unknown> | undefined,
        onSubmit: async (values) => {
            await axios.post('/api/comments', {
                content_type_id: contentTypeId,
                entry_id: entryId,
                parent_id: parentId ?? null,
                author_name: values.author_name,
                author_email: values.author_email,
                author_website: values.author_website || null,
                body: values.body.trim(),
            });
            form.setFieldValue('body', '');
            form.setFieldValue('author_website', '');
            onSubmitted?.();
        },
    });

    useEffect(() => {
        if (form.status !== 'success') return;
        const timer = window.setTimeout(() => form.setStatus('idle'), 4000);
        return () => window.clearTimeout(timer);
    }, [form.status]);

    const inputErrorClass = (field: CommentFormField) =>
        cn(
            'transition-all duration-200',
            form.errors[field] && form.touched[field] && 'border-destructive ring-2 ring-destructive/15',
        );

    if (form.status === 'success') {
        return (
            <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.35, ease: 'easeOut' }}
                className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700 dark:border-green-800 dark:bg-green-900/20 dark:text-green-300"
            >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span className="text-start">{labels.submitted}</span>
            </motion.div>
        );
    }

    return (
        <motion.form
            onSubmit={form.handleSubmit}
            animate={form.shake ? { x: [0, -10, 10, -7, 7, -3, 3, 0] } : { x: 0 }}
            transition={{ duration: 0.45 }}
            className={cn('space-y-3', !compact && 'rounded-xl border bg-muted/30 p-4')}
            noValidate
        >
            {!compact && (
                <h3 className="text-sm font-semibold text-start">{labels.leaveComment}</h3>
            )}

            {authUser ? (
                <div className="flex items-center gap-2 rounded-lg border bg-background px-3 py-2">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                        {authUser.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-sm text-muted-foreground text-start">
                        {labels.commentingAs}{' '}
                        <span className="font-semibold text-foreground">{authUser.name}</span>
                    </span>
                </div>
            ) : (
                <>
                    {!compact && (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                                <Input
                                    value={form.values.author_name}
                                    onChange={e => form.setFieldValue('author_name', e.target.value)}
                                    onBlur={() => form.touchField('author_name')}
                                    placeholder={labels.yourName}
                                    maxLength={100}
                                    aria-invalid={Boolean(form.errors.author_name && form.touched.author_name)}
                                    className={cn('h-9 text-sm text-start', inputErrorClass('author_name'))}
                                />
                                <FormFieldError message={form.touched.author_name ? form.errors.author_name : undefined} />
                            </div>
                            <div>
                                <Input
                                    type="email"
                                    value={form.values.author_email}
                                    onChange={e => form.setFieldValue('author_email', e.target.value)}
                                    onBlur={() => form.touchField('author_email')}
                                    placeholder={labels.email}
                                    maxLength={200}
                                    aria-invalid={Boolean(form.errors.author_email && form.touched.author_email)}
                                    className={cn('h-9 text-sm text-start', inputErrorClass('author_email'))}
                                />
                                <FormFieldError message={form.touched.author_email ? form.errors.author_email : undefined} />
                            </div>
                            <div className="sm:col-span-2">
                                <Input
                                    type="url"
                                    value={form.values.author_website}
                                    onChange={e => form.setFieldValue('author_website', e.target.value)}
                                    onBlur={() => form.touchField('author_website')}
                                    placeholder={labels.website}
                                    maxLength={300}
                                    aria-invalid={Boolean(form.errors.author_website && form.touched.author_website)}
                                    className={cn('h-9 text-sm text-start', inputErrorClass('author_website'))}
                                />
                                <FormFieldError message={form.touched.author_website ? form.errors.author_website : undefined} />
                            </div>
                        </div>
                    )}

                    {compact && (
                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <Input
                                    value={form.values.author_name}
                                    onChange={e => form.setFieldValue('author_name', e.target.value)}
                                    onBlur={() => form.touchField('author_name')}
                                    placeholder={labels.nameCompact}
                                    maxLength={100}
                                    className={cn('h-8 text-xs text-start', inputErrorClass('author_name'))}
                                />
                                <FormFieldError message={form.touched.author_name ? form.errors.author_name : undefined} />
                            </div>
                            <div>
                                <Input
                                    type="email"
                                    value={form.values.author_email}
                                    onChange={e => form.setFieldValue('author_email', e.target.value)}
                                    onBlur={() => form.touchField('author_email')}
                                    placeholder={labels.emailCompact}
                                    maxLength={200}
                                    className={cn('h-8 text-xs text-start', inputErrorClass('author_email'))}
                                />
                                <FormFieldError message={form.touched.author_email ? form.errors.author_email : undefined} />
                            </div>
                        </div>
                    )}
                </>
            )}

            <div>
                <div className="relative">
                    <textarea
                        value={form.values.body}
                        onChange={e => form.setFieldValue('body', e.target.value)}
                        onBlur={() => form.touchField('body')}
                        placeholder={labels.placeholder}
                        rows={compact ? 2 : 4}
                        maxLength={2000}
                        dir="auto"
                        aria-invalid={Boolean(form.errors.body && form.touched.body)}
                        className={cn(
                            'w-full rounded-md border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none text-start transition-all duration-200',
                            form.errors.body && form.touched.body && 'border-destructive ring-2 ring-destructive/15',
                        )}
                    />
                    <span className={cn(
                        'absolute bottom-2 end-3 text-[10px] transition-colors',
                        form.values.body.length > 1900 ? 'text-amber-600' : 'text-muted-foreground',
                        form.values.body.length >= 2000 && 'text-destructive',
                    )}>
                        {form.values.body.length}/2000
                    </span>
                </div>
                <FormFieldError message={form.touched.body ? form.errors.body : undefined} />
            </div>

            <AnimatePresence mode="wait">
                {form.formError ? (
                    <motion.div
                        key="server-error"
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        className="flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-xs text-destructive text-start"
                        role="alert"
                    >
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{form.formError}</span>
                    </motion.div>
                ) : null}
            </AnimatePresence>

            <div className="flex flex-wrap items-center gap-2 justify-end rtl:justify-start">
                {onCancel && (
                    <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
                        {labels.cancel}
                    </Button>
                )}
                <Button
                    type="submit"
                    size="sm"
                    disabled={form.status === 'loading'}
                    className="inline-flex items-center gap-2"
                >
                    {form.status === 'loading' ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                        <Send className="h-3.5 w-3.5 rtl:-scale-x-100" />
                    )}
                    <span>{parentId ? labels.reply : labels.postComment}</span>
                </Button>
            </div>
        </motion.form>
    );
}

// ---------------------------------------------------------------------------
// CommentItem (recursive for replies)
// ---------------------------------------------------------------------------
interface CommentItemProps {
    comment: Comment;
    contentTypeId: number;
    entryId: number;
    labels: CommentLabels;
    depth?: number;
}

function CommentItem({ comment, contentTypeId, entryId, labels, depth = 0 }: CommentItemProps) {
    const [liked, setLiked] = useState(() => localStorage.getItem(LIKED_KEY(comment.id)) === 'true');
    const [likesCount, setLikesCount] = useState(comment.likes_count);
    const [replying, setReplying] = useState(false);
    const [showReplies, setShowReplies] = useState(true);

    async function handleLike() {
        try {
            const res = await axios.post(`/api/comments/${comment.id}/like`);
            setLikesCount(res.data.likes_count);
            setLiked(res.data.liked);
            localStorage.setItem(LIKED_KEY(comment.id), String(res.data.liked));
        } catch { /* silently ignore */ }
    }

    return (
        <div className={cn(depth > 0 && 'ms-6 border-s-2 border-muted ps-4')}>
            <div className={cn(
                'group rounded-xl p-3 transition-colors hover:bg-muted/30',
                comment.is_pinned && 'border border-amber-200 bg-amber-50/40 dark:border-amber-800 dark:bg-amber-900/10',
            )}>
                <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                            {comment.author_name.charAt(0).toUpperCase()}
                        </div>
                        <div className="text-start">
                            <div className="flex flex-wrap items-center gap-1.5">
                                {comment.author_website ? (
                                    <a href={comment.author_website} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold hover:underline">
                                        {comment.author_name}
                                    </a>
                                ) : (
                                    <span className="text-sm font-semibold">{comment.author_name}</span>
                                )}
                                {comment.is_pinned && (
                                    <span className="rounded-full bg-amber-100 px-1.5 py-px text-[10px] font-semibold text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                                        {labels.pinned}
                                    </span>
                                )}
                            </div>
                            <p className="text-[11px] text-muted-foreground">
                                {timeAgo(comment.created_at, labels)}
                                {comment.edited_at && ` · ${labels.edited}`}
                            </p>
                        </div>
                    </div>
                </div>

                <p dir="auto" className="mt-2 text-sm leading-relaxed text-foreground/85 whitespace-pre-line text-start">{comment.body}</p>

                <div className="mt-2 flex items-center gap-3">
                    <button
                        onClick={handleLike}
                        className={cn(
                            'flex items-center gap-1 text-xs transition-colors',
                            liked ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
                        )}
                    >
                        <ThumbsUp className={cn('h-3.5 w-3.5', liked && 'fill-primary')} />
                        {likesCount > 0 && <span>{likesCount}</span>}
                    </button>

                    {depth < 2 && (
                        <button
                            onClick={() => setReplying(!replying)}
                            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                        >
                            <Reply className="h-3.5 w-3.5 rtl:-scale-x-100" />
                            {labels.reply}
                        </button>
                    )}
                </div>

                {replying && (
                    <div className="mt-3">
                        <CommentForm
                            contentTypeId={contentTypeId}
                            entryId={entryId}
                            parentId={comment.id}
                            labels={labels}
                            compact
                            onCancel={() => setReplying(false)}
                            onSubmitted={() => setReplying(false)}
                        />
                    </div>
                )}
            </div>

            {comment.replies.length > 0 && (
                <div className="mt-1 space-y-1">
                    {comment.replies.length > 2 && (
                        <button
                            onClick={() => setShowReplies(!showReplies)}
                            className="mb-1 ms-6 flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                        >
                            <ChevronDown className={cn('h-3 w-3 transition-transform', showReplies && 'rotate-180')} />
                            {showReplies
                                ? labels.hideReplies
                                : labels.showReplies.replace(':count', String(comment.replies.length))}
                        </button>
                    )}
                    {(showReplies || comment.replies.length <= 2) && comment.replies.map(reply => (
                        <CommentItem
                            key={reply.id}
                            comment={reply}
                            contentTypeId={contentTypeId}
                            entryId={entryId}
                            labels={labels}
                            depth={depth + 1}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

// ---------------------------------------------------------------------------
// Main exported component
// ---------------------------------------------------------------------------
function CommentSectionInner({ contentTypeId, entryId }: Omit<CommentSectionProps, 'allowComments'>) {
    const labels = useCommentLabels();
    const [comments, setComments] = useState<Comment[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [lastPage, setLastPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [fetchError, setFetchError] = useState<string | null>(null);

    async function fetchComments(p: number, append = false) {
        append ? setLoadingMore(true) : setLoading(true);
        setFetchError(null);
        try {
            const res = await axios.get('/api/comments', {
                params: { content_type_id: contentTypeId, entry_id: entryId, page: p, per_page: 10 },
            });
            const { data, meta } = res.data;
            setComments(prev => append ? [...prev, ...data] : data);
            setTotal(meta.total);
            setLastPage(meta.last_page);
            setPage(p);
        } catch (err: any) {
            const msg = err.response?.data?.message
                ?? err.response?.data?.error
                ?? labels.fetchFailed;
            setFetchError(msg);
        } finally {
            setLoading(false);
            setLoadingMore(false);
        }
    }

    useEffect(() => { fetchComments(1); }, [contentTypeId, entryId]);

    return (
        <section className="mt-10 border-t pt-8">
            <div className="mb-6 flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-muted-foreground" />
                <h2 className="text-lg font-bold text-start">
                    {labels.title} {total > 0 && <span className="text-muted-foreground font-normal text-base">({total})</span>}
                </h2>
            </div>

            {loading ? (
                <div className="flex justify-center py-10">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
            ) : fetchError ? (
                <p className="py-6 text-center text-sm text-destructive">{fetchError}</p>
            ) : (
                <div className="mb-6 space-y-2">
                    {comments.length === 0 ? (
                        <p className="py-6 text-center text-sm text-muted-foreground">{labels.empty}</p>
                    ) : (
                        comments.map(c => (
                            <CommentItem
                                key={c.id}
                                comment={c}
                                contentTypeId={contentTypeId}
                                entryId={entryId}
                                labels={labels}
                            />
                        ))
                    )}

                    {page < lastPage && (
                        <div className="flex justify-center pt-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => fetchComments(page + 1, true)}
                                disabled={loadingMore}
                            >
                                {loadingMore ? <Loader2 className="me-2 h-3.5 w-3.5 animate-spin" /> : null}
                                {labels.loadMore}
                            </Button>
                        </div>
                    )}
                </div>
            )}

            <CommentForm
                contentTypeId={contentTypeId}
                entryId={entryId}
                labels={labels}
                onSubmitted={() => fetchComments(1)}
            />
        </section>
    );
}

export default function CommentSection({ contentTypeId, entryId, allowComments = true }: CommentSectionProps) {
    if (!allowComments) {
        return null;
    }

    return <CommentSectionInner contentTypeId={contentTypeId} entryId={entryId} />;
}
