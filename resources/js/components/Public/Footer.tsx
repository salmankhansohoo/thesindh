import { Link } from '@inertiajs/react';
import { Facebook, Twitter, Instagram, Youtube, Mail, Phone, MapPin } from 'lucide-react';
import { getTranslation } from '@/utils/translation';

interface FooterProps {
    translations?: any;
}

export default function Footer({ translations }: FooterProps) {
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
        <footer className="border-t bg-muted/30">
            <div className="container mx-auto px-4 py-12">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                    {/* About Section */}
                    <div className="space-y-4">
                        <h3 className="font-bold text-lg">{getTranslation(translations?.frontend, 'footer.about', 'About Sindh')}</h3>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                            {getTranslation(translations?.frontend, 'footer.about_text', 'Discover the rich history, vibrant culture, and diverse geography of Sindh Province, Pakistan.')}
                        </p>
                    </div>

                    {/* Quick Links */}
                    <div className="space-y-4">
                        <h3 className="font-bold text-lg">{getTranslation(translations?.frontend, 'footer.quick_links', 'Quick Links')}</h3>
                        <ul className="space-y-2">
                            {navigation.map((item) => (
                                <li key={item.name}>
                                    <Link
                                        href={item.href}
                                        className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                                    >
                                        {item.name}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Contact */}
                    <div className="space-y-4">
                        <h3 className="font-bold text-lg">{getTranslation(translations?.frontend, 'footer.contact', 'Contact')}</h3>
                        <ul className="space-y-3">
                            <li className="flex items-center space-x-2 rtl:space-x-reverse text-sm text-muted-foreground">
                                <Mail className="h-4 w-4" />
                                <span>info@jeaysindh.pk</span>
                            </li>
                            <li className="flex items-center space-x-2 rtl:space-x-reverse text-sm text-muted-foreground">
                                <Phone className="h-4 w-4" />
                                <span>+92 21 123 4567</span>
                            </li>
                            <li className="flex items-center space-x-2 rtl:space-x-reverse text-sm text-muted-foreground">
                                <MapPin className="h-4 w-4" />
                                <span>{getTranslation(translations?.frontend, 'footer.location', 'Karachi, Sindh, Pakistan')}</span>
                            </li>
                        </ul>
                    </div>

                    {/* Social Media */}
                    <div className="space-y-4">
                        <h3 className="font-bold text-lg">{getTranslation(translations?.frontend, 'footer.follow_us', 'Follow Us')}</h3>
                        <div className="flex space-x-3 rtl:space-x-reverse">
                            {socialLinks.map((social) => (
                                <a
                                    key={social.label}
                                    href={social.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-10 h-10 rounded-full bg-primary/10 hover:bg-primary/20 flex items-center justify-center transition-colors"
                                    aria-label={social.label}
                                >
                                    <social.icon className="h-5 w-5 text-primary" />
                                </a>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Bottom Bar */}
                <div className="mt-12 pt-8 border-t">
                    <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
                        <p className="text-sm text-muted-foreground">
                            {getTranslation(translations?.frontend, 'footer.copyright', '© 2024 Jeay Sindh. All rights reserved.')}
                        </p>
                        <div className="flex space-x-6 rtl:space-x-reverse">
                            <Link href="#" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                                {getTranslation(translations?.frontend, 'footer.privacy', 'Privacy Policy')}
                            </Link>
                            <Link href="#" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                                {getTranslation(translations?.frontend, 'footer.terms', 'Terms of Service')}
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </footer>
    );
}