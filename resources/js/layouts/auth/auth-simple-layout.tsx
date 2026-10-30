import { Link } from '@inertiajs/react';
import { BookOpenText, Languages, ShieldCheck } from 'lucide-react';
import { type PropsWithChildren, useEffect } from 'react';

interface AuthLayoutProps {
    name?: string;
    title?: string;
    description?: string;
}

const highlights = [
    { icon: BookOpenText, text: 'Curate history, culture and geography of Sindh' },
    { icon: Languages, text: 'Publish in Sindhi, Urdu and English' },
    { icon: ShieldCheck, text: 'Role-based access for every editor' },
];

function BrandMark({ compact = false }: { compact?: boolean }) {
    return (
        <span className="flex items-center gap-3">
            <span
                className={`flex shrink-0 items-center justify-center rounded-xl bg-sidebar ring-1 ring-white/10 ${compact ? 'h-11 w-16' : 'h-14 w-24'}`}
            >
                <img src="/images/sindh-logo.webp" alt="" width={240} height={124} className="h-auto w-[85%]" />
            </span>
            <span className="flex flex-col leading-tight">
                <span className={`font-serif font-semibold ${compact ? 'text-lg text-foreground' : 'text-2xl text-white'}`}>The Sindh</span>
                <span className={`text-[11px] font-semibold tracking-[0.18em] uppercase ${compact ? 'text-primary' : 'text-ochre-400'}`}>
                    Content Studio
                </span>
            </span>
        </span>
    );
}

export default function AuthSimpleLayout({ children, title, description }: PropsWithChildren<AuthLayoutProps>) {
    // Force English / LTR on the entire document while any auth page is mounted.
    // data-auth-page tells LanguageContext to skip its MutationObserver restoration.
    useEffect(() => {
        const prevDir = document.documentElement.getAttribute('dir') ?? 'ltr';
        const prevLang = document.documentElement.getAttribute('lang') ?? 'en';
        const prevBodyFont = document.body.style.fontFamily;
        const prevBodyClass = document.body.className;

        document.body.setAttribute('data-auth-page', 'true');
        document.documentElement.setAttribute('dir', 'ltr');
        document.documentElement.setAttribute('lang', 'en');

        const baseClasses = document.body.className
            .split(/\s+/)
            .filter((cls) => !cls.startsWith('lang-') && cls !== 'ltr' && cls !== 'rtl')
            .join(' ')
            .trim();
        document.body.className = `${baseClasses} lang-en ltr`.trim();
        document.body.style.fontFamily = 'var(--font-sans)';

        return () => {
            document.body.removeAttribute('data-auth-page');
            document.documentElement.setAttribute('dir', prevDir);
            document.documentElement.setAttribute('lang', prevLang);
            document.body.style.fontFamily = prevBodyFont;
            document.body.className = prevBodyClass;
        };
    }, []);

    return (
        <div className="grid min-h-dvh bg-background lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]" dir="ltr">
            {/* Brand panel */}
            <aside className="relative hidden overflow-hidden bg-sidebar text-white lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
                <div
                    aria-hidden
                    className="absolute inset-0 bg-[url('/images/sindh/culture/ajrak-pattern.webp')] bg-[length:280px] opacity-[0.14]"
                />
                <div aria-hidden className="absolute inset-0 bg-gradient-to-br from-indus-950/95 via-indus-900/80 to-crimson-900/85" />
                <div aria-hidden className="absolute inset-x-0 bottom-0 h-1.5 bg-gradient-to-r from-crimson-700 via-ochre-500 to-crimson-700" />

                <Link href={route('home')} className="relative w-fit rounded-xl focus-visible:outline-ochre-400">
                    <BrandMark />
                    <span className="sr-only">Go to The Sindh home page</span>
                </Link>

                <div className="relative max-w-lg space-y-8">
                    <div className="space-y-4">
                        <p className="text-sm font-semibold tracking-[0.2em] text-ochre-400 uppercase">Preserving the heritage of Sindh</p>
                        <h2 className="font-serif text-4xl leading-tight font-semibold text-balance xl:text-5xl">
                            Tell the story of the Indus, one page at a time.
                        </h2>
                        <p className="text-base leading-relaxed text-indus-100/85">
                            The editorial workspace behind The Sindh: from Mohenjo-daro to the Sufi poets of Bhit Shah.
                        </p>
                    </div>

                    <ul className="space-y-3">
                        {highlights.map(({ icon: Icon, text }) => (
                            <li key={text} className="flex items-center gap-3 text-sm text-indus-50/90">
                                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/15">
                                    <Icon className="size-4 text-ochre-400" aria-hidden />
                                </span>
                                {text}
                            </li>
                        ))}
                    </ul>
                </div>

                <p className="relative text-xs text-indus-100/70">&copy; {new Date().getFullYear()} The Sindh. All rights reserved.</p>
            </aside>

            {/* Form */}
            <main className="flex items-center justify-center px-4 py-10 sm:px-8">
                <div className="w-full max-w-md">
                    <Link href={route('home')} className="mb-10 inline-block rounded-xl lg:hidden">
                        <BrandMark compact />
                        <span className="sr-only">Go to The Sindh home page</span>
                    </Link>

                    {(title || description) && (
                        <header className="mb-8 space-y-2">
                            {title && <h1 className="font-serif text-3xl font-semibold tracking-tight text-foreground">{title}</h1>}
                            {description && <p className="text-base text-muted-foreground">{description}</p>}
                        </header>
                    )}

                    <div className="space-y-6 rounded-2xl border border-border bg-card p-6 shadow-[0_1px_2px_rgb(28_25_23/0.04),0_12px_32px_-12px_rgb(28_25_23/0.12)] sm:p-8">
                        {children}
                    </div>

                    <p className="mt-6 text-center text-sm text-muted-foreground">
                        <Link href={route('home')} className="font-medium text-primary underline-offset-4 hover:underline">
                            &larr; Back to The Sindh
                        </Link>
                    </p>
                </div>
            </main>
        </div>
    );
}
