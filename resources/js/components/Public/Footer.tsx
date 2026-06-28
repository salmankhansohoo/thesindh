import { Link, usePage } from '@inertiajs/react';
import { Facebook, Twitter, Instagram, Youtube, Mail, Phone, MapPin, Heart, ArrowUpRight } from 'lucide-react';
import { Typography } from '@/components/Frontend/Typography';
import { getTranslation } from '@/utils/translation';
import { isPublicNavItemActive, normalizePublicPath } from '@/utils/public-nav';
import { cn } from '@/lib/utils';

interface FooterProps {
    translations?: any;
}

/** Prefer `footer.copyright_line` when set (e.g. Sindhi RTL) so text is not split awkwardly around the heart icon. */
function FooterAttribution({ translations }: { translations?: FooterProps['translations'] }) {
    const oneLine = getTranslation(translations?.frontend, 'footer.copyright_line', '').trim();
    if (oneLine) {
        return (
            <Typography
                variant="p"
                className="text-base text-[#F5F5DC]/50 font-black tracking-wide text-start max-w-2xl leading-relaxed text-pretty"
            >
                {oneLine}
            </Typography>
        );
    }

    return (
        <Typography
            variant="p"
            className="text-base text-[#F5F5DC]/50 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 font-black tracking-wide text-start md:justify-start"
        >
            <span className="inline whitespace-normal">
                {getTranslation(translations?.frontend, 'footer.copyright', '© 2026 The Sindh. Crafted with')}
            </span>
            <Heart
                className="h-4 w-4 shrink-0 text-[#880808] animate-pulse drop-shadow-[0_0_8px_rgba(136,8,8,0.8)]"
                aria-hidden
            />
            <span className="inline whitespace-normal">
                {getTranslation(translations?.frontend, 'footer.in_sindh', 'in the Heart of Sindh.')}
            </span>
        </Typography>
    );
}

export default function Footer({ translations }: FooterProps) {
    const currentUrl = usePage().url;

    const navigation = [
        { name: getTranslation(translations?.frontend, 'nav.home', 'Home'), href: route('home') },
        { name: getTranslation(translations?.frontend, 'nav.history', 'History'), href: route('public.history') },
        { name: getTranslation(translations?.frontend, 'nav.culture', 'Culture'), href: route('public.culture') },
        { name: getTranslation(translations?.frontend, 'nav.geography', 'Geography'), href: route('public.geography') },
        { name: getTranslation(translations?.frontend, 'nav.blogs', 'Blogs'), href: route('public.blogs.index') },
    ];

    const socialLinks = [
        { icon: Facebook, href: '#', label: 'Facebook' },
        { icon: Twitter, href: '#', label: 'Twitter' },
        { icon: Instagram, href: '#', label: 'Instagram' },
        { icon: Youtube, href: '#', label: 'Youtube' },
    ];

    return (
        <footer className="bg-[#000080] text-white pt-32 pb-16 relative overflow-hidden">
            {/* Background Pattern / Overlay */}
            <div className="absolute inset-0 opacity-10 pointer-events-none mix-blend-overlay" style={{ backgroundImage: 'url("/images/sindh/culture/ajrak-pattern.png")', backgroundSize: 'cover' }}></div>
            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[#DAA520] via-[#880808] to-[#DAA520] shadow-[0_4px_20px_rgba(218,165,32,0.5)]"></div>
            
            {/* Decorative Top Glow */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-32 bg-[#DAA520]/20 blur-[120px] rounded-full -z-10"></div>

            <div className="container mx-auto px-6 lg:px-12 relative z-10">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-20 mb-24">
                    {/* About Section */}
                    <div className="space-y-10 lg:col-span-1">
                        <div className="space-y-6">
                            <Link href="/" className="inline-block group">
                                <img 
                                    src="/Sindh_Tourism_Logo_Assam_artist-11-1200x621.png" 
                                    alt="Sindh Tourism" 
                                    className="h-28 md:h-32 object-contain filter drop-shadow-[0_10px_10px_rgba(0,0,0,0.5)] group-hover:scale-105 transition-transform duration-500"
                                />
                            </Link>
                            <Typography variant="p" className="text-[#F5F5DC]/90 leading-relaxed text-lg border-l-2 border-[#DAA520]/50 pl-6">
                                {getTranslation(translations?.frontend, 'footer.about_text', 'Discover the rich history, vibrant culture, and diverse geography of Sindh Province, Pakistan. A journey through millennia of human heritage.')}
                            </Typography>
                        </div>
                    </div>

                    {/* Quick Links */}
                    <div className="space-y-8">
                        <Typography variant="h3" className="font-black text-2xl text-[#DAA520] tracking-tight uppercase border-b border-white/10 pb-4 inline-block">
                            {getTranslation(translations?.frontend, 'footer.quick_links', 'Quick Links')}
                        </Typography>
                        <ul className="grid grid-cols-1 gap-4">
                            {navigation.map((item) => {
                                const active = isPublicNavItemActive(currentUrl, item.href);
                                return (
                                    <li key={item.name}>
                                        <Link
                                            href={item.href}
                                            aria-current={active ? 'page' : undefined}
                                            className={cn(
                                                'transition-all flex items-center gap-3 text-base group rounded-md -mx-2 px-2 py-1.5',
                                                active
                                                    ? 'text-[#DAA520] bg-[#DAA520]/10 ring-1 ring-[#DAA520]/30'
                                                    : 'text-[#F5F5DC]/80 hover:text-[#DAA520]',
                                            )}
                                        >
                                            <div
                                                className={cn(
                                                    'w-2 h-2 rounded-full transition-all duration-300',
                                                    active
                                                        ? 'bg-[#DAA520] scale-125 shadow-[0_0_8px_rgba(218,165,32,0.6)]'
                                                        : 'bg-[#880808] group-hover:scale-150 group-hover:bg-[#DAA520]',
                                                )}
                                            />
                                            <Typography variant="span" className="text-inherit font-inherit">
                                                {item.name}
                                            </Typography>
                                            <ArrowUpRight
                                                className={cn(
                                                    'h-4 w-4 transition-all duration-300 text-[#DAA520]',
                                                    active ? 'opacity-70 translate-x-0' : 'opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0',
                                                )}
                                            />
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>

                    {/* Contact */}
                    <div className="space-y-8">
                        <Typography variant="h3" className="font-black text-2xl text-[#DAA520] tracking-tight uppercase border-b border-white/10 pb-4 inline-block">
                            {getTranslation(translations?.frontend, 'footer.contact', 'Get In Touch')}
                        </Typography>
                        <ul className="space-y-6">
                            <li className="flex items-start space-x-4 rtl:space-x-reverse text-lg text-[#F5F5DC]/90 group cursor-default">
                                <div className="p-3 bg-white/5 rounded-xl group-hover:bg-[#880808]/20 transition-colors">
                                    <MapPin className="h-6 w-6 text-[#DAA520]" />
                                </div>
                                <Typography variant="span" className="pt-1">{getTranslation(translations?.frontend, 'footer.location', 'Karachi, Sindh, Pakistan')}</Typography>
                            </li>
                            <li className="flex items-center space-x-4 rtl:space-x-reverse text-lg text-[#F5F5DC]/90 hover:text-white transition-all group cursor-pointer">
                                <div className="p-3 bg-white/5 rounded-xl group-hover:bg-[#880808]/20 transition-colors">
                                    <Mail className="h-6 w-6 text-[#DAA520]" />
                                </div>
                                <Typography variant="span" className="">info@thesindh.com</Typography>
                            </li>
                            <li className="flex items-center space-x-4 rtl:space-x-reverse text-lg text-[#F5F5DC]/90 hover:text-white transition-all group cursor-pointer">
                                <div className="p-3 bg-white/5 rounded-xl group-hover:bg-[#880808]/20 transition-colors">
                                    <Phone className="h-6 w-6 text-[#DAA520]" />
                                </div>
                                {/* <Typography variant="span" className="">+92 21 123 4567</Typography> */}
                            </li>
                        </ul>
                    </div>

                    {/* Social Media */}
                    <div className="space-y-8">
                        <Typography variant="h3" className="font-black text-2xl text-[#DAA520] tracking-tight uppercase border-b border-white/10 pb-4 inline-block">
                            {getTranslation(translations?.frontend, 'footer.follow_us', 'Connect')}
                        </Typography>
                        <div className="space-y-6">
                            <Typography variant="p" className="text-[#F5F5DC]/80 text-lg">
                                {getTranslation(translations?.frontend, 'footer.newsletter', 'Join our community to stay updated on the soul of Sindh.')}
                            </Typography>
                            <div className="flex flex-wrap gap-4">
                                {socialLinks.map((social) => (
                                    <a
                                        key={social.label}
                                        href={social.href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="w-14 h-14 rounded-lg bg-white/5 border border-white/10 hover:bg-[#880808] hover:border-[#DAA520] hover:-translate-y-2 flex items-center justify-center transition-all duration-500 shadow-xl group/icon"
                                        aria-label={social.label}
                                    >
                                        <social.icon className="h-6 w-6 text-[#DAA520] group-hover/icon:text-white transition-colors" />
                                    </a>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Bottom Bar */}
                <div className="pt-12 border-t border-white/10 flex flex-col md:flex-row justify-between items-center gap-8">
                    <FooterAttribution translations={translations} />
                    
                    <div className="flex items-center gap-10">
                        <Link
                            href="/privacy-policy"
                            aria-current={normalizePublicPath(currentUrl) === '/privacy-policy' ? 'page' : undefined}
                            className={cn(
                                'text-sm font-black hover:tracking-widest transition-all duration-500 uppercase rounded-md px-2 py-1',
                                normalizePublicPath(currentUrl) === '/privacy-policy'
                                    ? 'text-[#DAA520] ring-1 ring-[#DAA520]/35 bg-[#DAA520]/10'
                                    : 'text-[#F5F5DC]/40 hover:text-[#DAA520]',
                            )}
                        >
                            {getTranslation(translations?.frontend, 'footer.privacy', 'Privacy')}
                        </Link>
                        <Link
                            href="/terms-of-service"
                            aria-current={normalizePublicPath(currentUrl) === '/terms-of-service' ? 'page' : undefined}
                            className={cn(
                                'text-sm font-black hover:tracking-widest transition-all duration-500 uppercase rounded-md px-2 py-1',
                                normalizePublicPath(currentUrl) === '/terms-of-service'
                                    ? 'text-[#DAA520] ring-1 ring-[#DAA520]/35 bg-[#DAA520]/10'
                                    : 'text-[#F5F5DC]/40 hover:text-[#DAA520]',
                            )}
                        >
                            {getTranslation(translations?.frontend, 'footer.terms', 'Terms')}
                        </Link>
                    </div>
                </div>
            </div>
            
            {/* Final Wave / Pattern Ornaments */}
            <div className="absolute bottom-0 left-0 w-full h-2 bg-gradient-to-r from-transparent via-[#DAA520]/20 to-transparent"></div>
        </footer>
    );
}