import { PlaceholderPattern } from '@/components/ui/placeholder-pattern';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { useTranslation } from '@/contexts/LanguageContext';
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
    stats: Record<'users' | 'posts' | 'pages' | 'media' | 'categories' | 'content_types' | 'dynamic_contents', number>;
    recentAudits: any[];
    recentLogins: any[];
    canSeeMore: boolean;
    recentPosts: any[];
    recentPages: any[];
    recentContentTypes: any[];
    recentDynamicContents: any[];
    recentMedia: any[];
    auth: { user: { name: string } };
}

const statCards = [
    {
        icon: Users,
        iconBg: 'from-blue-400 to-blue-600',
        label: 'Users',
        statKey: 'users',
        color: 'text-blue-600',
    },
    {
        icon: FileText,
        iconBg: 'from-green-400 to-green-600',
        label: 'Posts',
        statKey: 'posts',
        color: 'text-green-600',
    },
    {
        icon: Book,
        iconBg: 'from-indigo-400 to-indigo-600',
        label: 'Pages',
        statKey: 'pages',
        color: 'text-indigo-600',
    },
    {
        icon: Image,
        iconBg: 'from-purple-400 to-purple-600',
        label: 'Media',
        statKey: 'media',
        color: 'text-purple-600',
    },
    {
        icon: Folder,
        iconBg: 'from-yellow-400 to-yellow-600',
        label: 'Categories',
        statKey: 'categories',
        color: 'text-yellow-600',
    },
    {
        icon: Layers,
        iconBg: 'from-pink-400 to-pink-600',
        label: 'Content Types',
        statKey: 'content_types',
        color: 'text-pink-600',
    },
    {
        icon: FileText,
        iconBg: 'from-orange-400 to-orange-600',
        label: 'Dynamic Contents',
        statKey: 'dynamic_contents',
        color: 'text-orange-600',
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

export default function Dashboard({ stats, recentAudits, recentLogins, canSeeMore, recentPosts, recentPages, recentContentTypes, recentDynamicContents, recentMedia, auth }: DashboardProps) {
    const { t } = useTranslation();
    const breadcrumbs: BreadcrumbItem[] = [
        {
            title: t('dashboard.title', 'Dashboard'),
            href: '/dashboard',
        },
    ];

    // Multi-series monthly stats chart state
    const [monthlyStats, setMonthlyStats] = useState<{ months: string[]; series: Record<string, number[]> } | null>(null);
    const [loadingStats, setLoadingStats] = useState(false);
    useEffect(() => {
        setLoadingStats(true);
        axios.get(route('admin.dashboard.monthly-stats'))
            .then(res => setMonthlyStats(res.data))
            .finally(() => setLoadingStats(false));
    }, []);

    // Colors for each stat series
    const statSeries = [
        { key: 'users', label: 'Users', color: '#3b82f6' },
        { key: 'posts', label: 'Posts', color: '#22c55e' },
        { key: 'pages', label: 'Pages', color: '#6366f1' },
        { key: 'media', label: 'Media', color: '#a21caf' },
        { key: 'categories', label: 'Categories', color: '#fbbf24' },
        { key: 'content_types', label: 'Content Types', color: '#ec4899' },
        { key: 'dynamic_contents', label: 'Dynamic Contents', color: '#10b981' },
    ];

    // Helper to map key to label
    const statKeyToLabel = (key: string) => {
        const found = statSeries.find(s => s.key === key);
        return found ? found.label : key;
    };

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
            {statSeries.map(s => (
                <span
                    key={s.key}
                    onClick={() => toggleSeries(s.key)}
                    className={`flex items-center gap-1 px-3 py-1 rounded-full text-sm font-semibold cursor-pointer select-none border transition ${visibleSeries.includes(s.key) ? '' : 'opacity-40 grayscale'} `}
                    style={{ borderColor: s.color, color: s.color, background: visibleSeries.includes(s.key) ? s.color + '22' : 'transparent' }}
                >
                    <span className="inline-block w-3 h-3 rounded-full" style={{ background: s.color }}></span>
                    {s.label}
                </span>
            ))}
        </div>
    );

    // Use auth.user.name for welcome
    const firstName = auth?.user?.name?.split(' ')[0] || '';

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('dashboard.title', 'Dashboard')} />
            <div className="flex h-full flex-1 flex-col gap-8 rounded-xl p-4 bg-gradient-to-br from-slate-100/60 to-white dark:from-neutral-900 dark:to-neutral-950">
                {/* Personalized Welcome Message */}
                <div className="flex items-center justify-between mb-2">
                    <div>
                        <h2 className="text-xl md:text-2xl font-bold text-primary mb-1">{`Welcome back${firstName ? ', ' + firstName : ''}!`}</h2>
                        <span className="text-sm text-gray-500 dark:text-gray-600">Here's your latest dashboard overview.</span>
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
                                <DropdownMenuItem asChild>
                                    <Link href={route('admin.users.create')} className="flex items-center gap-2"><Plus className="h-4 w-4" /> {t('dashboard.create_user', 'Create User')}</Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                    <Link href={route('admin.posts.create')} className="flex items-center gap-2"><Plus className="h-4 w-4" /> {t('dashboard.create_post', 'Create Post')}</Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                    <Link href={route('admin.media.index')} className="flex items-center gap-2"><Plus className="h-4 w-4" /> {t('dashboard.upload_media', 'Upload Media')}</Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                    <Link href={route('admin.categories.index')} className="flex items-center gap-2"><Plus className="h-4 w-4" /> {t('dashboard.add_category', 'Add Category')}</Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                    <Link href={route('admin.content-types.create')} className="flex items-center gap-2"><Plus className="h-4 w-4" /> {t('dashboard.add_content_type', 'Add Content Type')}</Link>
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </div>

                {/* Compact Stat Cards + Charts Grid */}
                <motion.div
                    className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-4 w-full overflow-x-auto"
                    variants={staggerContainer}
                    initial="hidden"
                    animate="visible"
                >
                    {statCards.map((card, i) => {
                        const Icon = card.icon;
                        return (
                            <motion.div key={card.label} variants={cardFadeIn}>
                                <div className="rounded-xl border border-gray-200 dark:border-neutral-800 bg-white/80 dark:bg-neutral-900/80 shadow-sm p-3 flex flex-col items-center gap-2 min-w-[140px] max-w-[180px] mx-auto">
                                    <div className={`bg-gradient-to-tr ${card.iconBg} rounded-full p-2 mb-1 shadow flex items-center justify-center`}>
                                        <Icon className="h-5 w-5 text-white" />
                                    </div>
                                    <span
                                        className="text-xs font-semibold uppercase tracking-wide rounded-full px-2 py-0.5 mb-1
                                            text-gray-500 bg-gray-100
                                            dark:text-primary dark:bg-primary/10"
                                    >
                                        {t(`dashboard.${card.statKey}`, card.label)}
                                    </span>
                                    <div className="text-3xl font-bold text-gray-900 dark:text-primary"><CountUp target={stats[card.statKey as keyof typeof stats]} /></div>
                                    <div className="w-full h-14 flex items-end justify-center">
                                        {monthlyStats ? (
                                            <ResponsiveContainer width="100%" height="100%">
                                                <LineChart data={monthlyStats.months.slice(-6).map((month, idx) => ({
                                                    name: month,
                                                    value: monthlyStats.series[card.statKey]?.slice(-6)[idx] ?? 0,
                                                }))} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                                                    <Line type="monotone" dataKey="value" stroke={card.color.replace('text-', '').replace('-600', '') || '#6366f1'} strokeWidth={2} dot={false} />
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
                    <div className="rounded-2xl bg-white/60 dark:bg-neutral-900/80 backdrop-blur shadow-xl p-6 flex flex-col gap-4 col-span-2">
                        <div className="flex items-center gap-2 mb-2 justify-between">
                            <div className="flex items-center gap-2">
                                <BarChartIcon className="h-5 w-5 text-primary" />
                                <span className="text-lg font-bold text-gray-900 dark:text-white">Monthly Activity (Last 12 Months)</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    className={`px-3 py-1 rounded-full text-sm font-semibold flex items-center gap-1 border ${chartType === 'bar' ? 'bg-primary text-white' : 'bg-white dark:bg-neutral-800 text-gray-700 dark:text-gray-600'} transition`}
                                    onClick={() => setChartType('bar')}
                                >
                                    <BarChartIcon className="h-4 w-4" /> Bar
                                </button>
                                <button
                                    className={`px-3 py-1 rounded-full text-sm font-semibold flex items-center gap-1 border ${chartType === 'line' ? 'bg-primary text-white' : 'bg-white dark:bg-neutral-800 text-gray-700 dark:text-gray-600'} transition`}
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
                                                statSeries.forEach(s => {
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
                                            {statSeries.filter(s => visibleSeries.includes(s.key)).map(s => (
                                                <Bar key={s.key} dataKey={s.key} fill={s.color} stackId="a" radius={[8, 8, 0, 0]} />
                                            ))}
                                        </BarChart>
                                    ) : (
                                        <LineChart
                                            data={monthlyStats.months.map((month, idx) => {
                                                const row: any = { month };
                                                statSeries.forEach(s => {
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
                                            {statSeries.filter(s => visibleSeries.includes(s.key)).map(s => (
                                                <Line key={s.key} type="monotone" dataKey={s.key} stroke={s.color} strokeWidth={2} dot label={{ position: 'top', fill: s.color, fontSize: 12 }} />
                                            ))}
                                        </LineChart>
                                    )}
                                </ResponsiveContainer>
                            </>
                        )}
                    </div>
                </motion.div>
                {/* Recent Records Section */}
                <motion.div
                    className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-2"
                    variants={sectionFadeIn}
                    initial="hidden"
                    animate="visible"
                >
                    <RecentList title="Recent Posts" items={recentPosts} type="post" />
                    <RecentList title="Recent Pages" items={recentPages} type="page" />
                    <RecentList title="Recent Media" items={recentMedia} type="media" />
                    <RecentList title="Recent Content Types" items={recentContentTypes} type="content_type" />
                    <RecentList title="Recent Dynamic Contents" items={recentDynamicContents} type="dynamic_content" />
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

function RecentList({ title, items, type }: { title: string; items: any[]; type: string }) {
    // Map type to route
    const seeMoreRoutes: Record<string, string> = {
        post: route('admin.posts.index'),
        page: route('admin.pages.index'),
        media: route('admin.media.index'),
        content_type: route('admin.content-types.index'),
        dynamic_content: route('admin.dynamic-content.index', { contentType: '' }), // You may want to link to a general dynamic content list or landing page
    };
    const seeMoreLabel = 'See More';
    if (type === 'dynamic_content') {
        return (
            <div className="rounded-2xl bg-white/60 dark:bg-neutral-900/80 backdrop-blur shadow-xl p-4 flex flex-col h-full">
                <div className="font-bold text-primary mb-2">Recent Dynamic Contents</div>
                <ul className="divide-y divide-gray-200 dark:divide-neutral-800 flex-1">
                    {items && items.length > 0 ? items.map((item, idx) => (
                        <li key={item.record?.id || idx} className="py-2 flex flex-col gap-0.5">
                            <span className="font-semibold text-gray-900 dark:text-white text-sm truncate">
                                {item.record?.title || item.record?.name || item.record?.original_name || item.record?.slug || 'Untitled'}
                            </span>
                            <span className="text-xs text-gray-500 dark:text-gray-600">
                                {item.record?.created_at ? new Date(item.record.created_at).toLocaleString() : ''}
                            </span>
                            <span className="text-xs font-semibold">
                                <Link
                                    href={route('admin.dynamic-content.index', { contentType: item.content_type_api_id })}
                                    className="text-primary hover:underline"
                                >
                                    {item.content_type_name}
                                </Link>
                            </span>
                        </li>
                    )) : (
                        <li className="text-xs text-gray-400 dark:text-gray-600 italic py-2">No records found.</li>
                    )}
                </ul>
                <div className="flex justify-end mt-2">
                    <span className="text-primary text-sm font-semibold flex items-center gap-1 opacity-60 cursor-not-allowed">
                        See More <span aria-hidden>→</span>
                    </span>
                </div>
            </div>
        );
    }
    return (
        <div className="rounded-2xl bg-white/60 dark:bg-neutral-900/80 backdrop-blur shadow-xl p-4 flex flex-col h-full">
            <div className="font-bold text-primary mb-2">Recent {title}</div>
            <ul className="divide-y divide-gray-200 dark:divide-neutral-800 flex-1">
                {items && items.length > 0 ? items.map((item, idx) => (
                    <li key={item.id || idx} className="py-2 flex flex-col gap-0.5">
                        <span className="font-semibold text-gray-900 dark:text-white text-sm truncate">
                            {item.title || item.name || item.original_name || item.slug || 'Untitled'}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-600">
                            {item.created_at ? new Date(item.created_at).toLocaleString() : ''}
                        </span>
                    </li>
                )) : (
                    <li className="text-xs text-gray-400 dark:text-gray-600 italic py-2">No records found.</li>
                )}
            </ul>
            <div className="flex justify-end mt-2">
                <Link href={seeMoreRoutes[type] || '#'} className="text-primary text-sm font-semibold flex items-center gap-1 hover:underline">
                    See More <span aria-hidden>→</span>
                </Link>
            </div>
        </div>
    );
}
