import { PlaceholderPattern } from '@/components/ui/placeholder-pattern';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { useTranslation } from '@/contexts/LanguageContext';
import { usePermissions } from '@/hooks/usePermissions';
import { Button } from '@/components/ui/button';
import { Users, FileText, Image, Folder, Layers, Plus, Sparkles, BarChart as BarChartIcon, Book, PieChart as PieChartIcon, Loader2, LineChart as LineChartIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend, BarChart, Bar } from 'recharts';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { PieChart, Pie, Cell } from 'recharts';
import { useState, useEffect } from 'react';
import axios from 'axios';
import React from 'react';
import { CountUp } from '@/lib/CountUp';

interface DashboardProps {
    stats: Record<'users' | 'media' | 'content_types' | 'dynamic_contents' | 'pages' | 'posts', number | null>;
    recentAudits: any[];
    recentLogins: any[];
    canSeeMore: boolean;
    recentContentTypes: any[];
    recentContentManagers: any[];
    recentMedia: any[];
    auth: { user: { name: string } };
    pendingUpdates?: number;
}

const statCards = [
    {
        icon: Users,
        label: 'Users',
        statKey: 'users',
        color: 'var(--chart-3)',
        permission: 'view-users',
    },
    {
        icon: Image,
        label: 'Media',
        statKey: 'media',
        color: 'var(--chart-1)',
        permission: 'view-media',
    },
    {
        icon: Layers,
        label: 'Content Types',
        statKey: 'content_types',
        color: 'var(--chart-2)',
        permission: 'manage-content-types',
    },
    {
        icon: FileText,
        label: 'Dynamic Contents',
        statKey: 'dynamic_contents',
        color: 'var(--chart-4)',
        permission: 'access-content-manager',
    },
    {
        icon: Book,
        label: 'Pages',
        statKey: 'pages',
        color: 'var(--chart-5)',
        permission: 'access-content-manager',
    },
    {
        icon: FileText,
        label: 'Posts',
        statKey: 'posts',
        color: 'var(--color-ochre-700)',
        permission: 'access-content-manager',
    },
];

const cardVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

const sectionVariants = {
    hidden: { opacity: 0, scale: 0.98 },
    visible: { opacity: 1, scale: 1, transition: { duration: 0.5 } },
};

const welcomeVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { delay: 0.3, duration: 0.6 } },
};

const services = [
    { name: 'Translation', description: 'Language translation service for content.' },
    { name: 'Media Conversion', description: 'Convert and optimize media files.' },
    { name: 'Audit Logging', description: 'Track all system activities.' },
    { name: 'User Management', description: 'Manage users, roles, and permissions.' },
    { name: 'Content Builder', description: 'Flexible content creation tools.' },
    { name: 'API Access', description: 'Integrate with external systems.' },
];

// Animation variants
const staggerContainer = {
    hidden: {},
    visible: {
        transition: {
            staggerChildren: 0.08,
        },
    },
};
const cardFadeIn = {
    hidden: { opacity: 0, y: 24 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};
const sectionFadeIn = {
    hidden: { opacity: 0, scale: 0.98 },
    visible: { opacity: 1, scale: 1, transition: { duration: 0.6 } },
};
const slideUp = {
    hidden: { opacity: 0, y: 32 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6 } },
};

const statSeries = [
    { key: 'users', label: 'Users', color: 'var(--chart-3)', permission: 'view-users' },
    { key: 'media', label: 'Media', color: 'var(--chart-1)', permission: 'view-media' },
    { key: 'content_types', label: 'Content Types', color: 'var(--chart-2)', permission: 'manage-content-types' },
    { key: 'dynamic_contents', label: 'Dynamic Contents', color: 'var(--chart-4)', permission: 'access-content-manager' },
    { key: 'pages', label: 'Pages', color: 'var(--chart-5)', permission: 'access-content-manager' },
    { key: 'posts', label: 'Posts', color: 'var(--color-ochre-700)', permission: 'access-content-manager' },
];

// Helper to map key to label
const statKeyToLabel = (key: string) => {
    const found = statSeries.find(s => s.key === key);
    return found ? found.label : key;
};

export default function Dashboard({ stats, recentAudits, recentLogins, canSeeMore, recentContentTypes, recentContentManagers, recentMedia, auth, pendingUpdates = 0 }: DashboardProps) {
    const { t } = useTranslation();
    const { hasPermission, isAdmin } = usePermissions();
    const allowedStatCards = statCards.filter(c => hasPermission(c.permission));
    const allowedStatSeries = statSeries.filter(s => hasPermission(s.permission));
    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: t('dashboard.title', 'Dashboard'),
            href: route('admin.dashboard'),
        },
    ];

    // Use auth.user.name for welcome
    const firstName = auth?.user?.name?.split(' ')[0] || '';

    // Multi-series monthly stats chart state
    const [monthlyStats, setMonthlyStats] = useState<{ months: string[]; series: Record<string, number[]> } | null>(null);
    const [loadingStats, setLoadingStats] = useState(false);
    useEffect(() => {
        setLoadingStats(true);
        axios.get(route('admin.dashboard.monthly-stats'))
            .then(res => setMonthlyStats(res.data))
            .finally(() => setLoadingStats(false));
    }, []);

    // Chart type toggle state
    const [chartType, setChartType] = useState<'bar' | 'line'>('bar');
    // State for visible series (all visible by default)
    const [visibleSeries, setVisibleSeries] = useState<string[]>(statSeries.map(s => s.key));
    const toggleSeries = (key: string) => {
        setVisibleSeries(prev =>
            prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
        );
    };
    // Custom legend component
    const CustomLegend = () => (
        <div className="flex flex-wrap gap-3 mt-2">
            {allowedStatSeries.map(s => (
                <span
                    key={s.key}
                    onClick={() => toggleSeries(s.key)}
                    className={`flex items-center gap-1 px-3 py-1 rounded-full text-sm font-semibold cursor-pointer select-none border transition ${visibleSeries.includes(s.key) ? '' : 'opacity-40 grayscale'} `}
                    style={{ borderColor: s.color, color: s.color, background: visibleSeries.includes(s.key) ? `color-mix(in oklab, ${s.color} 13%, transparent)` : 'transparent' }}
                >
                    <span className="inline-block w-3 h-3 rounded-full" style={{ background: s.color }}></span>
                    {s.label}
                </span>
            ))}
        </div>
    );

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('dashboard.title', 'Dashboard')} />
            <div className="flex h-full flex-1 flex-col gap-8 rounded-xl p-4 md:p-6">
                {pendingUpdates > 0 && (
                    <div role="status" className="flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-amber-900 sm:flex-row sm:items-center sm:justify-between dark:border-amber-700/50 dark:bg-amber-950/30 dark:text-amber-200">
                        <span className="text-sm">
                            <strong>{pendingUpdates} database update{pendingUpdates === 1 ? '' : 's'}</strong> waiting from the latest upload.
                        </span>
                        <Button asChild size="sm">
                            <Link href={route('admin.system.updates')}>Review &amp; apply</Link>
                        </Button>
                    </div>
                )}

                {/* Personalized Welcome Message */}
                <div className="flex items-center justify-between mb-2">
                    <div>
                        <h2 className="mb-1 text-xl font-semibold tracking-tight text-foreground md:text-2xl">{`Welcome back${firstName ? ', ' + firstName : ''}!`}</h2>
                        <span className="text-sm text-muted-foreground">Here's your latest dashboard overview.</span>
                    </div>

                    {/* Top bar with Quick Links Dropdown */}
                    <div className="flex items-center justify-between mb-2 mt-0">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline" className="rounded-full px-5 py-2 text-base font-semibold flex items-center gap-2">
                                    <Plus className="h-5 w-5" /> {t('dashboard.quick_links', 'Quick Links')}
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="rounded-xl shadow-xl p-2 min-w-[220px]">
                                {isAdmin && (
                                    <DropdownMenuItem asChild>
                                        <Link href={route('admin.users.create')} className="flex items-center gap-2"><Plus className="h-4 w-4" /> {t('dashboard.create_user', 'Create User')}</Link>
                                    </DropdownMenuItem>
                                )}
                                {hasPermission('view-media') && (
                                    <DropdownMenuItem asChild>
                                        <Link href={route('admin.media.index')} className="flex items-center gap-2"><Plus className="h-4 w-4" /> {t('dashboard.upload_media', 'Upload Media')}</Link>
                                    </DropdownMenuItem>
                                )}
                                {hasPermission('view-categories') && (
                                    <DropdownMenuItem asChild>
                                        <Link href={route('admin.content-manager.index')} className="flex items-center gap-2"><Plus className="h-4 w-4" /> {t('dashboard.add_category', 'Add Category')}</Link>
                                    </DropdownMenuItem>
                                )}
                                {hasPermission('manage-content-types') && (
                                    <DropdownMenuItem asChild>
                                        <Link href={route('admin.content-types.index')} className="flex items-center gap-2"><Plus className="h-4 w-4" /> {t('dashboard.add_content_type', 'Add Content Type')}</Link>
                                    </DropdownMenuItem>
                                )}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </div>

                {/* Compact Stat Cards + Charts Grid */}
                <motion.div
                    className="grid w-full grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6"
                    variants={staggerContainer}
                    initial="hidden"
                    animate="visible"
                >
                    {allowedStatCards.map((card, i) => {
                        const Icon = card.icon;
                        return (
                            <motion.div key={card.label} variants={cardFadeIn}>
                                <div className="flex h-full flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-sm transition-shadow duration-200 hover:shadow-md">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                            {t(`dashboard.${card.statKey}`, card.label)}
                                        </span>
                                        <span
                                            className="flex size-9 shrink-0 items-center justify-center rounded-lg"
                                            style={{ backgroundColor: `color-mix(in oklab, ${card.color} 14%, transparent)`, color: card.color }}
                                        >
                                            <Icon className="size-[18px]" aria-hidden />
                                        </span>
                                    </div>
                                    <div className="text-3xl font-semibold tracking-tight text-card-foreground tabular-nums"><CountUp target={stats[card.statKey as keyof typeof stats] ?? 0} /></div>
                                    <div className="w-full h-14 flex items-end justify-center">
                                        {monthlyStats ? (
                                            <ResponsiveContainer width="100%" height="100%">
                                                <LineChart data={monthlyStats.months.slice(-6).map((month, idx) => ({
                                                    name: month,
                                                    value: monthlyStats.series[card.statKey]?.slice(-6)[idx] ?? 0,
                                                }))} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                                                    <Line type="monotone" dataKey="value" stroke={card.color} strokeWidth={2} dot={false} isAnimationActive={false} />
                                                    <XAxis dataKey="name" hide />
                                                    <YAxis hide />
                                                </LineChart>
                                            </ResponsiveContainer>
                                        ) : (
                                            <span className="text-xs text-gray-300 dark:text-gray-500">&nbsp;</span>
                                        )}
                                    </div>
                                </div>
                            </motion.div>
                        );
                    })}
                </motion.div>
                {/* Advanced Charts Section: Multi-series Bar/Line Chart */}
                <motion.div
                    className="grid gap-8 md:grid-cols-2 mt-2"
                    variants={sectionFadeIn}
                    initial="hidden"
                    animate="visible"
                >
                    {/* Multi-series Bar/Line Chart */}
                    <div className="col-span-2 flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm">
                        <div className="flex items-center gap-2 mb-2 justify-between">
                            <div className="flex items-center gap-2">
                                <BarChartIcon className="h-5 w-5 text-primary" />
                                <span className="text-lg font-semibold text-card-foreground">Monthly Activity (Last 12 Months)</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    className={`px-3 py-1 rounded-full text-sm font-semibold flex items-center gap-1 border ${chartType === 'bar' ? 'border-primary bg-primary text-primary-foreground' : 'bg-card text-muted-foreground hover:text-foreground'} transition`}
                                    onClick={() => setChartType('bar')}
                                >
                                    <BarChartIcon className="h-4 w-4" /> Bar
                                </button>
                                <button
                                    className={`px-3 py-1 rounded-full text-sm font-semibold flex items-center gap-1 border ${chartType === 'line' ? 'border-primary bg-primary text-primary-foreground' : 'bg-card text-muted-foreground hover:text-foreground'} transition`}
                                    onClick={() => setChartType('line')}
                                >
                                    <LineChartIcon className="h-4 w-4" /> Line
                                </button>
                            </div>
                        </div>
                        {loadingStats || !monthlyStats ? (
                            <div className="flex items-center justify-center h-56">
                                <Loader2 className="animate-spin h-8 w-8 text-gray-400" />
                            </div>
                        ) : (
                            <>
                                <CustomLegend />
                                <ResponsiveContainer width="100%" height={320}>
                                    {chartType === 'bar' ? (
                                        <BarChart
                                            data={monthlyStats.months.map((month, idx) => {
                                                const row: any = { month };
                                                allowedStatSeries.forEach(s => {
                                                    row[s.key] = monthlyStats.series[s.key]?.[idx] ?? 0;
                                                });
                                                return row;
                                            })}
                                            margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                                        >
                                            <CartesianGrid strokeDasharray="3 3" />
                                            <XAxis dataKey="month" />
                                            <YAxis allowDecimals={false} />
                                            <Tooltip formatter={(value, name) => [value, statKeyToLabel(String(name))]} />
                                            {allowedStatSeries.filter(s => visibleSeries.includes(s.key)).map(s => (
                                                <Bar key={s.key} dataKey={s.key} fill={s.color} stackId="a" radius={[8, 8, 0, 0]} />
                                            ))}
                                        </BarChart>
                                    ) : (
                                        <LineChart
                                            data={monthlyStats.months.map((month, idx) => {
                                                const row: any = { month };
                                                allowedStatSeries.forEach(s => {
                                                    row[s.key] = monthlyStats.series[s.key]?.[idx] ?? 0;
                                                });
                                                return row;
                                            })}
                                            margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                                        >
                                            <CartesianGrid strokeDasharray="3 3" />
                                            <XAxis dataKey="month" />
                                            <YAxis allowDecimals={false} />
                                            <Tooltip formatter={(value, name) => [value, statKeyToLabel(String(name))]} />
                                            {allowedStatSeries.filter(s => visibleSeries.includes(s.key)).map(s => (
                                                <Line key={s.key} type="monotone" dataKey={s.key} stroke={s.color} strokeWidth={2} dot label={{ position: 'top', fill: s.color, fontSize: 12 }} />
                                            ))}
                                        </LineChart>
                                    )}
                                </ResponsiveContainer>
                            </>
                        )}
                    </div>
                </motion.div>
                {/* Services List Section */}
                <motion.div
                    className="rounded-2xl bg-white/60 dark:bg-neutral-900/80 backdrop-blur shadow-xl p-6 flex flex-col gap-4 mt-2"
                    variants={slideUp}
                    initial="hidden"
                    animate="visible"
                >
                    <div className="flex items-center gap-2 mb-2">
                        <Sparkles className="h-5 w-5 text-primary" />
                        <span className="text-lg font-bold text-gray-900 dark:text-white">{t('dashboard.services', 'Available Services')}</span>
                    </div>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                        {services.map((service) => (
                            <li key={service.name} className="rounded-xl border border-gray-200 dark:border-neutral-800 bg-white/90 dark:bg-neutral-900/90 shadow p-4 flex flex-col gap-1">
                                <span className="font-semibold text-primary text-base">{service.name}</span>
                                <span className="text-sm text-gray-600 dark:text-gray-600">{service.description}</span>
                            </li>
                        ))}
                    </ul>
                </motion.div>
                {/* Recent Activity Section: Split into Audits and Logins */}
                <motion.div
                    className="grid gap-8 md:grid-cols-2"
                    variants={sectionFadeIn}
                    initial="hidden"
                    animate="visible"
                >
                    {/* Recent Audit Activity */}
                    <motion.div variants={sectionFadeIn} className="rounded-2xl bg-white/60 dark:bg-neutral-900/80 backdrop-blur shadow-xl p-6 min-h-[220px] flex flex-col h-full">
                        <div className="flex items-center gap-2 mb-2">
                            <Sparkles className="h-5 w-5 text-primary" />
                            <span className="text-lg font-bold text-gray-900 dark:text-white">{t('dashboard.recent_activity', 'Recent Activity')}</span>
                        </div>
                        <div className="flex-1 flex flex-col gap-4">
                            {(!recentAudits || recentAudits.length === 0) && (
                                <div className="text-center text-sm text-gray-400 dark:text-gray-600">
                                    {t('dashboard.recent_activity_placeholder', 'Recent activity will appear here.')}
                                </div>
                            )}
                            {recentAudits && recentAudits.map((audit, idx) => (
                                <div key={`audit-${audit.id}`} className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-400/30 to-blue-600/60 flex items-center justify-center">
                                        <Users className="h-5 w-5 text-blue-700 dark:text-blue-300" />
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 text-sm font-semibold">
                                            <span>{audit.user?.name || `User #${audit.user_id}`}</span>
                                            <Badge className="text-xs" variant="outline">{audit.event}</Badge>
                                            <span className="text-xs text-gray-500 dark:text-gray-600">{audit.auditable_type?.split('\\').pop()}</span>
                                        </div>
                                        <div className="text-xs text-gray-500 dark:text-gray-600">{audit.created_at ? new Date(audit.created_at).toLocaleString() : ''}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="flex justify-end mt-2">
                            <Link href={route('admin.settings.audit-logs')} className="text-primary text-sm font-semibold flex items-center gap-1 hover:underline">
                                See More <span aria-hidden>→</span>
                            </Link>
                        </div>
                    </motion.div>
                    {/* Recent Login Activity */}
                    <motion.div variants={sectionFadeIn} className="rounded-2xl bg-white/60 dark:bg-neutral-900/80 backdrop-blur shadow-xl p-6 min-h-[220px] flex flex-col h-full">
                        <div className="flex items-center gap-2 mb-2">
                            <Sparkles className="h-5 w-5 text-primary" />
                            <span className="text-lg font-bold text-gray-900 dark:text-white">Recent Login Activity</span>
                        </div>
                        <div className="flex-1 flex flex-col gap-4">
                            {(!recentLogins || recentLogins.length === 0) && (
                                <div className="text-center text-sm text-gray-400 dark:text-gray-600">No recent login activity.</div>
                            )}
                            {recentLogins && recentLogins.map((login, idx) => (
                                <div key={`login-${login.id}`} className="flex items-center gap-3">
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${login.status?.success ? 'bg-green-400/30' : 'bg-red-400/30'}`}> 
                                        <Users className={`h-5 w-5 ${login.status?.success ? 'text-green-700 dark:text-green-300' : 'text-red-700 dark:text-red-300'}`} />
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 text-sm font-semibold">
                                            <span>{login.username || `User #${login.user_id}`}</span>
                                            <Badge className="text-xs" variant={login.status?.success ? 'default' : 'destructive'}>{login.status?.success ? 'Login Success' : 'Login Failed'}</Badge>
                                            <span className="text-xs text-gray-500 dark:text-gray-600">{login.device_info?.browser} on {login.device_info?.platform}</span>
                                        </div>
                                        <div className="text-xs text-gray-500 dark:text-gray-600">{login.login_at ? new Date(login.login_at).toLocaleString() : ''}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="flex justify-end mt-2">
                        {recentLogins && recentLogins.length > 0 && (
                            <div className="flex justify-end mt-2">
                                <Link href={route('admin.settings.login-history')} className="text-primary text-sm font-semibold flex items-center gap-1 hover:underline">
                                    See More <span aria-hidden>→</span>
                                </Link>
                            </div>
                        )}
                        </div>
                    </motion.div>
                </motion.div>
            </div>
        </AppLayout>
    );
}
