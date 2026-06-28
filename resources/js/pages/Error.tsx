import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { motion } from 'framer-motion';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import {
  ArrowLeft,
  Home,
  LayoutDashboard,
  LockKeyhole,
  ServerCrash,
  ShieldAlert,
  WifiOff,
  Ghost,
  Mail,
} from 'lucide-react';
import FontProvider from '@/components/Frontend/FontProvider';
import AnimatedSection, { FadeIn } from '@/components/Frontend/AnimatedSection';

interface Props {
  status: number;
  message?: string | null;
  context?: 'admin' | 'public';
}

type StatusConfig = {
  title: string;
  defaultMessage: string;
  icon: React.ElementType;
  accent: string;
  iconBg: string;
  glow: string;
  ring: string;
  badge: string;
  tips: string[];
};

const statusConfig: Record<number, StatusConfig> = {
  403: {
    title: 'Access denied',
    defaultMessage: 'You do not have permission to view this page.',
    icon: LockKeyhole,
    accent: 'from-amber-500 via-orange-500 to-rose-500',
    iconBg: 'from-amber-400/20 via-orange-400/10 to-rose-400/20',
    glow: 'bg-amber-500/20',
    ring: 'ring-amber-500/20',
    badge: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200',
    tips: [
      'Your account role may not include this feature.',
      'Ask a Super Admin or Admin to grant the required permission.',
      'You can still use other areas of the CMS you have access to.',
    ],
  },
  404: {
    title: 'Page not found',
    defaultMessage: 'The page you are looking for could not be found.',
    icon: Ghost,
    accent: 'from-violet-500 via-purple-500 to-indigo-500',
    iconBg: 'from-violet-400/20 via-purple-400/10 to-indigo-400/20',
    glow: 'bg-violet-500/20',
    ring: 'ring-violet-500/20',
    badge: 'bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-200',
    tips: [
      'The link may be outdated or the page was moved.',
      'Use the sidebar or dashboard to find what you need.',
      'Go back and try navigating from the main menu.',
    ],
  },
  500: {
    title: 'Server error',
    defaultMessage: 'Something went wrong on our end. Please try again later.',
    icon: ServerCrash,
    accent: 'from-rose-500 via-red-500 to-orange-500',
    iconBg: 'from-rose-400/20 via-red-400/10 to-orange-400/20',
    glow: 'bg-rose-500/20',
    ring: 'ring-rose-500/20',
    badge: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-200',
    tips: [
      'This is usually temporary — refresh the page in a moment.',
      'If the problem continues, contact your site administrator.',
    ],
  },
  503: {
    title: 'Service unavailable',
    defaultMessage: 'The service is temporarily unavailable. Please try again shortly.',
    icon: WifiOff,
    accent: 'from-slate-500 via-zinc-500 to-stone-500',
    iconBg: 'from-slate-400/20 via-zinc-400/10 to-stone-400/20',
    glow: 'bg-slate-500/20',
    ring: 'ring-slate-500/20',
    badge: 'bg-slate-100 text-slate-800 dark:bg-slate-900/40 dark:text-slate-200',
    tips: [
      'We may be performing maintenance or updates.',
      'Please wait a few minutes and try again.',
    ],
  },
};

const fallbackConfig: StatusConfig = {
  title: 'Something went wrong',
  defaultMessage: 'An unexpected error occurred.',
  icon: ShieldAlert,
  accent: 'from-primary via-primary/80 to-primary/60',
  iconBg: 'from-primary/20 via-primary/10 to-primary/5',
  glow: 'bg-primary/20',
  ring: 'ring-primary/20',
  badge: 'bg-muted text-muted-foreground',
  tips: ['Try going back or return to the dashboard.'],
};

function getConfig(status: number): StatusConfig {
  return statusConfig[status] ?? fallbackConfig;
}

function ErrorHero({
  status,
  message,
  isAdmin,
}: {
  status: number;
  message?: string | null;
  isAdmin: boolean;
}) {
  const config = getConfig(status);
  const Icon = config.icon;
  const description = message?.trim() || config.defaultMessage;

  return (
    <div className={`relative overflow-hidden ${isAdmin ? 'min-h-[calc(100vh-8rem)]' : 'min-h-screen'}`}>
      {/* Ambient background */}
      <div className="pointer-events-none absolute inset-0">
        <div className={`absolute -left-24 top-0 h-72 w-72 rounded-full blur-3xl ${config.glow}`} />
        <div className={`absolute -right-24 bottom-0 h-80 w-80 rounded-full blur-3xl ${config.glow} opacity-60`} />
        {isAdmin ? (
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.6),_transparent_55%)] dark:bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.04),_transparent_55%)]" />
        ) : (
          <>
            <div className="absolute inset-0 bg-jewel-gradient opacity-40" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_transparent_0%,_#000010_100%)] opacity-90" />
          </>
        )}
      </div>

      <div className="relative z-10 flex min-h-[inherit] items-center justify-center px-4 py-10 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-2xl"
        >
          {/* Watermark code */}
          <div className="relative mb-2 text-center">
            <span
              className={`select-none text-[7rem] font-black leading-none tracking-tighter sm:text-[9rem] ${
                isAdmin
                  ? 'text-foreground/[0.04] dark:text-white/[0.04]'
                  : 'text-white/[0.06]'
              }`}
              aria-hidden
            >
              {status}
            </span>
            <div className="absolute inset-0 flex items-center justify-center">
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.15, duration: 0.45, type: 'spring', stiffness: 200 }}
                className={`relative flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br ${config.iconBg} ring-1 ${config.ring} shadow-2xl backdrop-blur-xl`}
              >
                <div className={`absolute inset-0 rounded-3xl bg-gradient-to-br ${config.accent} opacity-20`} />
                <Icon className={`relative h-11 w-11 ${isAdmin ? 'text-foreground' : 'text-white'}`} strokeWidth={1.5} />
              </motion.div>
            </div>
          </div>

          {/* Main card */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.45 }}
            className={`rounded-3xl border p-8 shadow-2xl backdrop-blur-xl sm:p-10 ${
              isAdmin
                ? 'border-border/60 bg-card/90 dark:bg-card/80'
                : 'border-white/10 bg-white/[0.04]'
            }`}
          >
            <div className="space-y-6 text-center">
              <div className="space-y-3">
                <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] ${config.badge}`}>
                  Error {status}
                </span>
                <h1 className={`text-3xl font-bold tracking-tight sm:text-4xl ${isAdmin ? '' : 'text-white'}`}>
                  {config.title}
                </h1>
                <p className={`mx-auto max-w-md text-base leading-relaxed ${isAdmin ? 'text-muted-foreground' : 'text-white/70'}`}>
                  {description}
                </p>
              </div>

              <div className={`mx-auto h-px w-16 bg-gradient-to-r ${config.accent} opacity-60`} />

              {/* Actions */}
              <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className={`min-w-[140px] rounded-xl ${!isAdmin ? 'border-white/15 bg-white/5 text-white hover:bg-white/10 hover:text-white' : ''}`}
                  onClick={() => window.history.back()}
                >
                  <ArrowLeft className="h-4 w-4" />
                  Go back
                </Button>

                {isAdmin ? (
                  <Button asChild size="lg" className={`min-w-[140px] rounded-xl bg-gradient-to-r ${config.accent} border-0 text-white shadow-lg hover:opacity-90`}>
                    <Link href="/admin/dashboard">
                      <LayoutDashboard className="h-4 w-4" />
                      Dashboard
                    </Link>
                  </Button>
                ) : (
                  <Button asChild size="lg" className="min-w-[140px] rounded-xl bg-jewel-gradient border-0 text-white shadow-lg hover:opacity-90">
                    <Link href="/">
                      <Home className="h-4 w-4" />
                      Return home
                    </Link>
                  </Button>
                )}
              </div>
            </div>

            {/* Tips */}
            {config.tips.length > 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.35, duration: 0.4 }}
                className={`mt-8 rounded-2xl border p-5 text-left ${
                  isAdmin
                    ? 'border-border/50 bg-muted/30'
                    : 'border-white/10 bg-white/[0.03]'
                }`}
              >
                <p className={`mb-3 text-xs font-semibold uppercase tracking-[0.15em] ${isAdmin ? 'text-muted-foreground' : 'text-white/50'}`}>
                  What you can do
                </p>
                <ul className="space-y-2.5">
                  {config.tips.map((tip) => (
                    <li
                      key={tip}
                      className={`flex items-start gap-2.5 text-sm leading-relaxed ${isAdmin ? 'text-muted-foreground' : 'text-white/65'}`}
                    >
                      <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gradient-to-r ${config.accent}`} />
                      {tip}
                    </li>
                  ))}
                </ul>

                {status === 403 && isAdmin && (
                  <div className={`mt-4 flex items-center gap-2 text-xs ${isAdmin ? 'text-muted-foreground' : 'text-white/50'}`}>
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    <span>Need access? Contact your site administrator to update your role permissions.</span>
                  </div>
                )}
              </motion.div>
            )}
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}

function PublicErrorPage({ status, message }: Props) {
  const config = getConfig(status);

  return (
    <FontProvider>
      <Head title={config.title} />
      <div className="min-h-screen bg-[#000010]">
        <AnimatedSection>
          <FadeIn>
            <ErrorHero status={status} message={message} isAdmin={false} />
          </FadeIn>
        </AnimatedSection>
      </div>
    </FontProvider>
  );
}

function AdminErrorPage({ status, message }: Props) {
  const config = getConfig(status);

  return (
    <AppLayout noPadding>
      <Head title={config.title} />
      <ErrorHero status={status} message={message} isAdmin />
    </AppLayout>
  );
}

export default function Error({ status, message, context }: Props) {
  const isAdmin =
    context === 'admin' ||
    (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin'));

  if (isAdmin) {
    return <AdminErrorPage status={status} message={message} context={context} />;
  }

  return <PublicErrorPage status={status} message={message} context={context} />;
}
