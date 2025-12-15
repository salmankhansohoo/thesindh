import React, { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import { AdminLayout } from '@/layouts/AdminLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { Globe, Type, Languages as LanguagesIcon, Palette, ArrowLeft } from 'lucide-react';
import { motion } from 'framer-motion';
import { Link } from '@inertiajs/react';
import { Input } from '@/components/ui/input';
import { Save } from 'lucide-react';

interface Font {
    id: number;
    name: string;
    display_name: string;
    family_name: string;
    type: 'system' | 'local' | 'uploaded' | 'web_font';
    is_active: boolean;
}

interface Language {
    id: number;
    name: string;
    native_name: string;
    code: string;
    locale: string;
    flag_emoji?: string;
    is_rtl: boolean;
    is_active: boolean;
    is_frontend_active: boolean;
    is_frontend_default: boolean;
    frontend_font_family?: string;
    frontend_body_font_family?: string;
    frontend_heading_font_family?: string;
}

interface Props {
    languages: Language[];
    availableFonts: Font[];
}

export default function LanguageFontSettings({ languages, availableFonts }: Props) {
    const [selectedLanguage, setSelectedLanguage] = useState<Language | null>(
        languages.find(lang => lang.is_frontend_default) || languages[0] || null
    );

    const { data, setData, put, processing, errors } = useForm({
        frontend_font_family: selectedLanguage?.frontend_font_family || '',
        frontend_body_font_family: selectedLanguage?.frontend_body_font_family || '',
        frontend_heading_font_family: selectedLanguage?.frontend_heading_font_family || '',
    });

    // Update form data when language selection changes
    React.useEffect(() => {
        if (selectedLanguage) {
            setData({
                frontend_font_family: selectedLanguage.frontend_font_family || '',
                frontend_body_font_family: selectedLanguage.frontend_body_font_family || '',
                frontend_heading_font_family: selectedLanguage.frontend_heading_font_family || '',
            });
        }
    }, [selectedLanguage, setData]);

    const fontOptions = availableFonts.map((font) => ({
        value: font.family_name,
        label: font.display_name,
        type: font.type,
    }));

    // Add system fonts
    const systemFonts = [
        { value: 'Arial, sans-serif', label: 'Arial', type: 'system' },
        { value: 'Helvetica, sans-serif', label: 'Helvetica', type: 'system' },
        { value: '"Times New Roman", serif', label: 'Times New Roman', type: 'system' },
        { value: 'Georgia, serif', label: 'Georgia', type: 'system' },
        { value: 'Verdana, sans-serif', label: 'Verdana', type: 'system' },
        { value: '"Courier New", monospace', label: 'Courier New', type: 'system' },
    ];

    const allFontOptions = [
        ...systemFonts,
        ...fontOptions.filter(font => font.type !== 'system'),
    ];

    const frontendActiveLanguages = languages.filter(lang => lang.is_frontend_active);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!selectedLanguage) {
            toast.error('Please select a language first');
            return;
        }

        put(route('admin.languages.font-settings.update', selectedLanguage.id), {
            onSuccess: () => {
                toast.success(`Font settings updated for ${selectedLanguage.name}`);
                // Update the selected language data locally
                setSelectedLanguage({
                    ...selectedLanguage,
                    frontend_font_family: data.frontend_font_family,
                    frontend_body_font_family: data.frontend_body_font_family,
                    frontend_heading_font_family: data.frontend_heading_font_family,
                });
            },
            onError: () => {
                toast.error('Failed to update font settings');
            },
        });
    };

    return (
        <AdminLayout>
            <Head title="Language Font Settings" />

            <div className="container mx-auto p-6 max-w-6xl">
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="space-y-8 fade-in"
                >
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.1 }}
                    >
                        <div className="flex items-center justify-between sticky top-0 z-20 bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md py-4 px-2 rounded-b-2xl shadow-md mb-2">
                            <div className="flex items-center gap-4">
                                <Button variant="ghost" size="sm" asChild className="cursor-pointer hover:bg-primary/10 transition-colors">
                                    <Link href={route('admin.languages.index')}>
                                        <ArrowLeft className="h-4 w-4" />
                                        Back to Languages
                                    </Link>
                                </Button>
                                <div>
                                    <h1 className="text-lg md:text-2xl font-bold tracking-tight">Font Settings</h1>
                                    <p className="text-sm text-muted-foreground">
                                        Configure font settings for {selectedLanguage?.name}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <Badge variant={selectedLanguage?.is_active ? 'default' : 'secondary'} className="rounded-full px-3 py-1 text-xs shadow">
                                    {selectedLanguage?.is_active ? 'Active' : 'Inactive'}
                                </Badge>
                            </div>
                        </div>
                    </motion.div>
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <Card className="bg-white/80 dark:bg-neutral-900/80 rounded-2xl shadow-xl border-none">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Type className="h-5 w-5" />
                                    Font Configuration
                                </CardTitle>
                                <p className="text-sm text-muted-foreground">
                                    Configure the default fonts for this language
                                </p>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <Label htmlFor="frontend_font_family">Default Font Family</Label>
                                        <Select
                                            value={data.frontend_font_family}
                                            onValueChange={(value) => setData('frontend_font_family', value)}
                                        >
                                            <SelectTrigger className="cursor-pointer">
                                                <SelectValue placeholder="Select default font (inherits from global if empty)" />
                                            </SelectTrigger>
                                            <SelectContent className="cursor-pointer">
                                                <SelectItem value="">Use Global Default</SelectItem>
                                                {allFontOptions.map((font) => (
                                                    <SelectItem key={font.value} value={font.value} className="cursor-pointer">
                                                        <span style={{ fontFamily: font.value }}>
                                                            {font.label} {font.type !== 'system' && `(${font.type})`}
                                                        </span>
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {errors.frontend_font_family && (
                                            <p className="text-sm text-red-500">{errors.frontend_font_family}</p>
                                        )}
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="frontend_heading_font_family">Heading Font Family</Label>
                                        <Select
                                            value={data.frontend_heading_font_family}
                                            onValueChange={(value) => setData('frontend_heading_font_family', value)}
                                        >
                                            <SelectTrigger className="cursor-pointer">
                                                <SelectValue placeholder="Select heading font (inherits from default if empty)" />
                                            </SelectTrigger>
                                            <SelectContent className="cursor-pointer">
                                                <SelectItem value="">Use Default Font</SelectItem>
                                                {allFontOptions.map((font) => (
                                                    <SelectItem key={font.value} value={font.value} className="cursor-pointer">
                                                        <span style={{ fontFamily: font.value }}>
                                                            {font.label} {font.type !== 'system' && `(${font.type})`}
                                                        </span>
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {errors.frontend_heading_font_family && (
                                            <p className="text-sm text-red-500">{errors.frontend_heading_font_family}</p>
                                        )}
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="frontend_body_font_family">Body Text Font</Label>
                                    <Select
                                        value={data.frontend_body_font_family}
                                        onValueChange={(value) => setData('frontend_body_font_family', value)}
                                    >
                                        <SelectTrigger className="cursor-pointer">
                                            <SelectValue placeholder="Select body font (inherits from default if empty)" />
                                        </SelectTrigger>
                                        <SelectContent className="cursor-pointer">
                                            <SelectItem value="">Use Default Font</SelectItem>
                                            {allFontOptions.map((font) => (
                                                <SelectItem key={font.value} value={font.value} className="cursor-pointer">
                                                    <span style={{ fontFamily: font.value }}>
                                                        {font.label} {font.type !== 'system' && `(${font.type})`}
                                                    </span>
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {errors.frontend_body_font_family && (
                                        <p className="text-sm text-red-500">{errors.frontend_body_font_family}</p>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                        <div className="flex justify-end">
                            <Button type="submit" disabled={processing} className="cursor-pointer hover:bg-primary/10 transition-colors">
                                <Save className="h-4 w-4 mr-2" />
                                {processing ? 'Saving...' : 'Save Font Settings'}
                            </Button>
                        </div>
                    </form>
                </motion.div>
            </div>
        </AdminLayout>
    );
}
