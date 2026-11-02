import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    RefreshCw, Trash2, Filter, CheckCircle2, XCircle,
    Clock, Loader2, Bot, Languages
} from 'lucide-react';
import { useConfirmDialog } from '@/components/confirm-dialog';
import { usePermissions } from '@/hooks/usePermissions';
import { useTranslation } from '@/contexts/LanguageContext';

interface Activity {
    id: number;
    provider: string;
    ai_model: string;
    source_language: string;
    target_language: string;
    model_name: string;
    model_id: number;
    field_name: string;
    original_text: string;
    translated_text: string | null;
    status: 'pending' | 'processing' | 'completed' | 'failed';
    error_message: string | null;
    triggered_by: string | null;
    created_at: string;
}

interface Stats { total: number; completed: number; failed: number; processing: number; }

interface Props {
    pollInterval?: number; // ms, default 4000
}

const STATUS_META = {
    completed:  { icon: CheckCircle2, color: 'text-green-600',  bg: 'bg-green-50 dark:bg-green-900/30',  label: 'Completed' },
    failed:     { icon: XCircle,      color: 'text-red-600',    bg: 'bg-red-50 dark:bg-red-900/30',      label: 'Failed'    },
    processing: { icon: Loader2,      color: 'text-blue-600',   bg: 'bg-blue-50 dark:bg-blue-900/30',    label: 'Processing'},
    pending:    { icon: Clock,        color: 'text-gray-500',   bg: 'bg-gray-50 dark:bg-gray-900/30',    label: 'Pending'   },
} as const;

const PROVIDER_COLORS: Record<string, string> = {
    gemini:    'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300',
    openai:    'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300',
    anthropic: 'bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300',
    deepl:     'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-300',
    azure:     'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/50 dark:text-cyan-300',
};

export default function AIActivityLog({ pollInterval = 4000 }: Props) {
    const { t } = useTranslation();
    const { confirm: confirmDialog } = useConfirmDialog();
    const { isSuperAdmin } = usePermissions();
    const [activities, setActivities] = useState<Activity[]>([]);
    const [stats, setStats] = useState<Stats>({ total: 0, completed: 0, failed: 0, processing: 0 });
    const [loading, setLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState<string>('all');
    const [clearing, setClearing] = useState(false);

    const fetchActivities = useCallback(async () => {
        try {
            const params = filterStatus !== 'all' ? { status: filterStatus } : {};
            const { data } = await axios.get(route('admin.ai-translations.activities'), { params });
            setActivities(data.activities);
            setStats(data.stats);
        } catch (e) {
            // silent on poll
        } finally {
            setLoading(false);
        }
    }, [filterStatus]);

    // Initial fetch + auto-poll
    useEffect(() => {
        setLoading(true);
        fetchActivities();
        const id = setInterval(fetchActivities, pollInterval);
        return () => clearInterval(id);
    }, [fetchActivities, pollInterval]);

    const clearActivities = async (status: string) => {
        const description = status === 'all'
            ? t('admin.dialogs.clear_all_activities', 'Clear all activities?')
            : t('admin.dialogs.clear_activities', 'Clear :status activities?', { status });
        if (!(await confirmDialog({ description, confirmLabel: t('admin.dialogs.clear', 'Clear'), destructive: true }))) return;
        setClearing(true);
        try {
            await axios.delete(route('admin.ai-translations.clear-activities'), { data: { status } });
            await fetchActivities();
        } finally {
            setClearing(false);
        }
    };

    const filtered = filterStatus === 'all'
        ? activities
        : activities.filter(a => a.status === filterStatus);

    const formatTime = (iso: string) => {
        const d = new Date(iso);
        return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    };

    return (
        <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
            <CardHeader>
                <div className="flex items-center justify-between flex-wrap gap-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                        <Bot className="h-5 w-5 text-primary" />
                        AI Translation Activity
                        {stats.processing > 0 && (
                            <Badge variant="secondary" className="animate-pulse bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
                                <Loader2 className="h-3 w-3 animate-spin mr-1 inline" />
                                {stats.processing} running
                            </Badge>
                        )}
                    </CardTitle>

                    <div className="flex items-center gap-2 flex-wrap">
                        {/* Stats summary */}
                        <span className="text-xs text-muted-foreground">
                            ✓ {stats.completed} · ✗ {stats.failed} · Total {stats.total}
                        </span>

                        {/* Filter */}
                        <select
                            value={filterStatus}
                            onChange={e => setFilterStatus(e.target.value)}
                            className="text-xs border rounded-full px-3 py-1 bg-background"
                        >
                            <option value="all">All</option>
                            <option value="completed">Completed</option>
                            <option value="failed">Failed</option>
                            <option value="processing">Processing</option>
                        </select>

                        <Button size="sm" variant="ghost" onClick={fetchActivities} className="rounded-full">
                            <RefreshCw className="h-3 w-3" />
                        </Button>

                        {/* Logs are kept until a Super Admin removes them. */}
                        {isSuperAdmin && (
                            <Button
                                size="sm"
                                variant="outline"
                                className="rounded-full text-red-600 hover:bg-red-50 border-red-200"
                                onClick={() => clearActivities('all')}
                                disabled={clearing}
                            >
                                {clearing ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
                                <span className="ms-1">{t('admin.dialogs.clear', 'Clear')}</span>
                            </Button>
                        )}
                    </div>
                </div>
            </CardHeader>

            <CardContent>
                {loading ? (
                    <div className="flex items-center justify-center py-10">
                        <Loader2 className="animate-spin h-6 w-6 text-muted-foreground" />
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="text-center py-10 text-sm text-muted-foreground">
                        <Languages className="h-8 w-8 mx-auto mb-2 opacity-40" />
                        No activity records yet. Run an AI translation to see results here.
                    </div>
                ) : (
                    <div className="divide-y divide-border/50 max-h-[480px] overflow-y-auto">
                        <AnimatePresence>
                            {filtered.map(activity => {
                                const meta = STATUS_META[activity.status] ?? STATUS_META.pending;
                                const StatusIcon = meta.icon;
                                return (
                                    <motion.div
                                        key={activity.id}
                                        layout
                                        initial={{ opacity: 0, y: -8 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: 8 }}
                                        className={`py-3 px-2 rounded-xl ${meta.bg} mb-1`}
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex items-start gap-2 min-w-0">
                                                <StatusIcon className={`h-4 w-4 mt-0.5 flex-shrink-0 ${meta.color} ${activity.status === 'processing' ? 'animate-spin' : ''}`} />
                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-2 flex-wrap text-xs">
                                                        <span className="font-semibold">{activity.model_name} #{activity.model_id}</span>
                                                        <span className="text-muted-foreground">· {activity.field_name}</span>
                                                        <Badge className={`text-[10px] px-2 py-0 rounded-full ${PROVIDER_COLORS[activity.provider] ?? 'bg-gray-100 text-gray-700'}`}>
                                                            {activity.provider}
                                                        </Badge>
                                                        <span className="text-muted-foreground">{activity.source_language} → {activity.target_language}</span>
                                                    </div>
                                                    <p className="text-xs text-muted-foreground mt-1 truncate max-w-xs">
                                                        <span className="font-medium text-foreground">Original:</span> {activity.original_text?.slice(0, 80)}{(activity.original_text?.length ?? 0) > 80 ? '…' : ''}
                                                    </p>
                                                    {activity.translated_text && (
                                                        <p className="text-xs text-green-700 dark:text-green-400 mt-0.5 truncate max-w-xs">
                                                            <span className="font-medium">Translated:</span> {activity.translated_text?.slice(0, 80)}{(activity.translated_text?.length ?? 0) > 80 ? '…' : ''}
                                                        </p>
                                                    )}
                                                    {activity.error_message && (
                                                        <p className="text-xs text-red-600 mt-0.5">{activity.error_message}</p>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="flex-shrink-0 text-right">
                                                <span className={`text-[10px] font-semibold ${meta.color}`}>{meta.label}</span>
                                                <p className="text-[10px] text-muted-foreground">{formatTime(activity.created_at)}</p>
                                                {activity.triggered_by && (
                                                    <p className="text-[10px] text-muted-foreground">by {activity.triggered_by}</p>
                                                )}
                                            </div>
                                        </div>
                                    </motion.div>
                                );
                            })}
                        </AnimatePresence>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
