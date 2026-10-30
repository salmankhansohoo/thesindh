import { Link, usePage } from '@inertiajs/react';
import { Facebook, Twitter, Instagram, Youtube, Linkedin, Mail, Phone, MapPin, Heart, type LucideIcon } from 'lucide-react';
import { Typography } from '@/components/Frontend/Typography';
import { getTranslation } from '@/utils/translation';
import { isPublicNavItemActive, normalizePublicPath } from '@/utils/public-nav';
import { cn } from '@/lib/utils';
import type { SharedData } from '@/types';

interface FooterProps {
    translations?: any;
}

/** Prefer `footer.copyright_line` when set (e.g. Sindhi RTL) so text is not split awkwardly around the heart icon. */
function FooterAttribution({ translations }: { translations?: FooterProps['translations'] }) {
    const oneLine = getTranslation(translations?.frontend, 'footer.copyright_line', '').trim();
    if (oneLine) {
        return (
            <Typography variant="p" className="max-w-2xl text-sm leading-relaxed text-pretty text-[#F6F1E4]/70">
                {oneLine}
            </Typography>
        );
    }

    return (
        <Typography variant="p" className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-[#F6F1E4]/70">
            <span>{getTranslation(translations?.frontend, 'footer.copyright', `© ${new Date().getFullYear()} The Sindh. Crafted with`)}</span>
            <Heart className="h-3.5 w-3.5 shrink-0 fill-[#c93a2f] text-[#c93a2f]" aria-label="love" />
            <span>{getTranslation(translations?.frontend, 'footer.in_sindh', 'in the Heart of Sindh.')}</span>
        </Typography>
    );
}

export default function Footer({ translations }: FooterProps) {
    const { url: currentUrl, props } = usePage<SharedData>();
    const settings = (props as any).frontendSettings ?? {};
    const social = settings.social ?? {};
    const contact = settings.contact ?? {};
    const t = (key: string, fallback: string) => getTranslation(translations?.frontend, key, fallback);

    const navigation = [
        { name: t('nav.home', 'Home'), href: route('home') },
        { name: t('nav.history', 'History'), href: route('public.history') },
        { name: t('nav.culture', 'Culture'), href: route('public.culture') },
        { name: t('nav.geography', 'Geography'), href: route('public.geography') },
        { name: t('nav.blogs', 'Blogs'), href: route('public.blogs.index') },
    ];

    // Only show networks an admin has actually configured in Settings.
    const socialLinks = (
        [
            { icon: Facebook, href: social.facebook_url, label: 'Facebook' },
            { icon: Twitter, href: social.twitter_url, label: 'X (Twitter)' },
            { icon: Instagram, href: social.instagram_url, label: 'Instagram' },
            { icon: Youtube, href: social.youtube_url, label: 'YouTube' },
            { icon: Linkedin, href: social.linkedin_url, label: 'LinkedIn' },
        ] as { icon: LucideIcon; href?: string; label: string }[]
    ).filter((s) => typeof s.href === 'string' && /^https?:\/\//.test(s.href));

    const email: string = contact.contact_email || 'info@thesindh.com';
    const phone: string = contact.contact_phone || '';
    const address: string = contact.contact_address || t('footer.location', 'Karachi, Sindh, Pakistan');

    const legalLinks = [
        { href: '/privacy-policy', label: t('footer.privacy', 'Privacy') },
        { href: '/terms-of-service', label: t('footer.terms', 'Terms') },
    ];

    const headingClass = 'text-xs font-semibold tracking-[0.22em] text-[#DAA520] uppercase';

    return (
        <footer className="relative isolate overflow-hidden bg-[#0e0e45] text-[#F6F1E4]">
            <div aria-hidden className="ajrak-band" />
            <div aria-hidden className="ajrak-texture absolute inset-0 -z-10 opacity-[0.06]" />

            <div className="container mx-auto px-4 pt-16 pb-10 md:px-8 md:pt-20">
                <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-12">
                    {/* Brand */}
                    <div className="space-y-6 lg:col-span-5">
                        <Link href={route('home')} className="inline-flex items-center gap-4 rounded-md">
                            <img src="/images/sindh-logo.webp" alt="" width={240} height={124} className="h-16 w-auto" />
                            <Typography variant="span" font="heading" className="text-2xl font-semibold text-white">
                                {t('site.name', 'The Sindh')}
                            </Typography>
                        </Link>
                        <Typography variant="p" className="max-w-md leading-relaxed text-[#F6F1E4]/80">
                            {t(
                                'footer.about_text',
                                'Discover the rich history, vibrant culture, and diverse geography of Sindh Province, Pakistan. A journey through millennia of human heritage.',
                            )}
                        </Typography>
                        {socialLinks.length > 0 && (
                            <ul className="flex flex-wrap gap-2" aria-label={t('footer.follow_us', 'Connect')}>
                                {socialLinks.map(({ icon: Icon, href, label }) => (
                                    <li key={label}>
                                        <a
                                            href={href}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            aria-label={label}
                                            className="flex h-11 w-11 items-center justify-center rounded-md border border-white/15 text-[#F6F1E4]/85 transition-colors hover:border-[#DAA520] hover:text-[#DAA520]"
                                        >
                                            <Icon className="h-5 w-5" aria-hidden />
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    {/* Explore */}
                    <nav aria-label={t('footer.quick_links', 'Quick Links')} className="space-y-5 lg:col-span-3">
                        <Typography variant="h3" font="accent" className={headingClass}>
                            {t('footer.quick_links', 'Quick Links')}
                        </Typography>
                        <ul className="space-y-1">
                            {navigation.map((item) => {
                                const active = isPublicNavItemActive(currentUrl, item.href);
                                return (
                                    <li key={item.name}>
                                        <Link
                                            href={item.href}
                                            aria-current={active ? 'page' : undefined}
                                            className={cn(
                                                'inline-flex min-h-10 items-center transition-colors',
                                                active ? 'text-[#DAA520]' : 'text-[#F6F1E4]/85 hover:text-white',
                                            )}
                                        >
                                            <Typography variant="span" font="links" className="text-inherit">
                                                {item.name}
                                            </Typography>
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </nav>

                    {/* Contact */}
                    <div className="space-y-5 lg:col-span-4">
                        <Typography variant="h3" font="accent" className={headingClass}>
                            {t('footer.contact', 'Get In Touch')}
                        </Typography>
                        <address className="space-y-3 not-italic">
                            <p className="flex items-start gap-3 text-[#F6F1E4]/85">
                                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#DAA520]" aria-hidden />
                                <span>{address}</span>
                            </p>
                            <a href={`mailto:${email}`} className="flex min-h-10 items-center gap-3 text-[#F6F1E4]/85 transition-colors hover:text-white">
                                <Mail className="h-5 w-5 shrink-0 text-[#DAA520]" aria-hidden />
                                <span>{email}</span>
                            </a>
                            {phone && (
                                <a
                                    href={`tel:${phone.replace(/[^\d+]/g, '')}`}
                                    className="flex min-h-10 items-center gap-3 text-[#F6F1E4]/85 transition-colors hover:text-white"
                                >
                                    <Phone className="h-5 w-5 shrink-0 text-[#DAA520]" aria-hidden />
                                    <span dir="ltr">{phone}</span>
                                </a>
                            )}
                        </address>
                        <Typography variant="p" className="text-sm text-[#F6F1E4]/70">
                            {t('footer.newsletter', 'Join our community to stay updated on the soul of Sindh.')}
                        </Typography>
                    </div>
                </div>

                <div className="mt-14 flex flex-col gap-4 border-t border-white/10 pt-8 md:flex-row md:items-center md:justify-between">
                    <FooterAttribution translations={translations} />
                    <ul className="flex items-center gap-6">
                        {legalLinks.map((link) => {
                            const active = normalizePublicPath(currentUrl) === link.href;
                            return (
                                <li key={link.href}>
                                    <Link
                                        href={link.href}
                                        aria-current={active ? 'page' : undefined}
                                        className={cn('text-sm transition-colors', active ? 'text-[#DAA520]' : 'text-[#F6F1E4]/70 hover:text-white')}
                                    >
                                        {link.label}
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            </div>
        </footer>
    );
}
