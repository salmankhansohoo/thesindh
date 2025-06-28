import React, { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type User as AuthUser } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { useTranslation } from '@/contexts/LanguageContext';

interface Font {
    id: number;
    name: string;
    display_name: string;
    family_name: string;
    type: 'local' | 'uploaded' | 'web_font';
    file_path?: string;
    url?: string;
    css_properties?: Record<string, string>;
    description?: string;
    is_active: boolean;
    is_rtl?: boolean;
    language?: string;
    text_direction?: 'ltr' | 'rtl' | 'auto';
    sort_order: number;
    preview_text: string;
    sample_text_rtl?: string;
}

interface Props {
    font: Font;
    localFontFiles: string[];
    auth: { user: AuthUser };
}

export default function FontsEdit({ font, localFontFiles, auth }: Props) {
    const { t } = useTranslation();
    
    const breadcrumbs: BreadcrumbItem[] = [
        { title: t('dashboard', 'Dashboard'), href: route('admin.dashboard') },
        { title: t('fonts', 'Fonts'), href: route('admin.fonts.index') },
        { title: font.display_name, href: route('admin.fonts.show', font.id) },
        { title: t('edit', 'Edit'), href: route('admin.fonts.edit', font.id) },
    ];

    const [previewText, setPreviewText] = useState(font.preview_text);

    // Type assertion for conversion fields that may not be in the interface yet
    const fontWithConversion = font as Font & {
        auto_convert_to_webfont?: boolean;
        conversion_options?: string[];
        converted_files?: Record<string, string>;
    };

    const { data, setData, post, processing, errors } = useForm({
        name: font.name,
        display_name: font.display_name,
        family_name: font.family_name,
        type: font.type,
        file_path: font.file_path || '',
        url: font.url || '',
        font_file: null as File | null,
        css_properties: font.css_properties || {},
        description: font.description || '',
        is_active: font.is_active as boolean,
        sort_order: font.sort_order,
        preview_text: font.preview_text,
        auto_convert_to_webfont: fontWithConversion.auto_convert_to_webfont || false,
        conversion_options: fontWithConversion.conversion_options || ['woff', 'woff2'],
        is_rtl: font.is_rtl || false,
        language: font.language || '',
        text_direction: font.text_direction || 'ltr',
        sample_text_rtl: font.sample_text_rtl || '',
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        const formData = new FormData();
        Object.keys(data).forEach(key => {
            const value = data[key as keyof typeof data];
            if (key === 'font_file' && value instanceof File) {
                formData.append(key, value);
            } else if (key === 'css_properties' && typeof value === 'object') {
                formData.append(key, JSON.stringify(value));
            } else if (key === 'conversion_options' && Array.isArray(value)) {
                formData.append(key, JSON.stringify(value));
            } else if (value !== null && value !== undefined) {
                formData.append(key, String(value));
            }
        });

        post(route('admin.fonts.update', font.id), {
            forceFormData: true,
            onSuccess: () => {
                toast.success('Font updated successfully');
            },
            onError: () => {
                toast.error('Failed to update font');
            }
        });
    };

    const handleTypeChange = (type: 'local' | 'uploaded' | 'web_font') => {
        setData({ ...data, type, file_path: '', url: '', font_file: null });
    };

    const handleLocalFontChange = (filePath: string) => {
        setData({ ...data, file_path: filePath });
    };

    const generateSlug = (text: string) => {
        return text.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    };

    const handleDisplayNameChange = (displayName: string) => {
        setData({
            ...data,
            display_name: displayName,
            name: generateSlug(displayName),
            family_name: displayName,
        });
    };

    const handleRtlChange = (isRtl: boolean) => {
        const updates = {
            ...data,
            is_rtl: isRtl,
        };

        if (isRtl) {
            // Auto-set defaults for RTL fonts
            if (!data.language) {
                updates.language = 'sindhi';
            }
            if (data.text_direction === 'ltr') {
                updates.text_direction = 'rtl' as const;
            }
            if (!data.sample_text_rtl) {
                updates.sample_text_rtl = 'سنڌي ٻولي جو نمونو - هي سنڌي فانٽ جو امتحان آهي';
            }
        }

        setData(updates);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs} auth={auth}>
            <Head title={`Edit Font: ${font.display_name}`} />

            <div className="space-y-8 fade-in">
                <div className="flex items-center gap-4 sticky top-0 z-20 bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md py-4 px-2 rounded-b-2xl shadow-md mb-2">
                    <Link href={route('admin.fonts.index')}>
                        <Button variant="ghost" size="sm">
                            <ArrowLeft className="h-4 w-4 mr-2" />
                            Back to Fonts
                        </Button>
                    </Link>
                    <div>
                        <h1 className="text-lg md:text-2xl font-bold text-gray-900">Edit Font</h1>
                        <p className="text-sm text-gray-600">Update font settings and properties.</p>
                    </div>
                </div>
                <form onSubmit={handleSubmit} className="space-y-8">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Main Form */}
                        <div className="lg:col-span-2 space-y-8">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Font Details</CardTitle>
                                    <CardDescription>
                                        Update font information and settings
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div>
                                        <Label htmlFor="type">Font Type</Label>
                                        <Select value={data.type} onValueChange={handleTypeChange}>
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="local">Local Font</SelectItem>
                                                <SelectItem value="uploaded">Upload Font File</SelectItem>
                                                <SelectItem value="web_font">Web Font (Google Fonts, etc.)</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        {errors.type && <p className="text-red-500 text-sm mt-1">{errors.type}</p>}
                                    </div>

                                    {data.type === 'local' && (
                                        <div>
                                            <Label htmlFor="file_path">Local Font File</Label>
                                            <Select value={data.file_path} onValueChange={handleLocalFontChange}>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select a local font file" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {localFontFiles.map((file) => (
                                                        <SelectItem key={file} value={file}>
                                                            {file}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            {data.file_path && (
                                                <p className="text-sm text-gray-500 mt-1">
                                                    Current: {data.file_path}
                                                </p>
                                            )}
                                            {errors.file_path && <p className="text-red-500 text-sm mt-1">{errors.file_path}</p>}
                                        </div>
                                    )}

                                    {data.type === 'uploaded' && (
                                        <div>
                                            <Label htmlFor="font_file">Replace Font File</Label>
                                            <Input
                                                id="font_file"
                                                type="file"
                                                accept=".ttf,.otf,.woff,.woff2"
                                                onChange={(e) => setData('font_file', e.target.files?.[0] || null)}
                                            />
                                            {font.file_path && !data.font_file && (
                                                <p className="text-sm text-gray-500 mt-1">
                                                    Current: {font.file_path}
                                                </p>
                                            )}
                                            <p className="text-sm text-gray-500 mt-1">
                                                Leave empty to keep current file. Supported formats: TTF, OTF, WOFF, WOFF2 (Max 5MB)
                                            </p>
                                            {errors.font_file && <p className="text-red-500 text-sm mt-1">{errors.font_file}</p>}
                                        </div>
                                    )}

                                    {data.type === 'web_font' && (
                                        <div>
                                            <Label htmlFor="url">Font URL</Label>
                                            <Input
                                                id="url"
                                                type="url"
                                                value={data.url}
                                                onChange={(e) => setData('url', e.target.value)}
                                                placeholder="https://fonts.googleapis.com/css2?family=..."
                                            />
                                            <p className="text-sm text-gray-500 mt-1">
                                                URL to the font CSS file (e.g., Google Fonts)
                                            </p>
                                            {errors.url && <p className="text-red-500 text-sm mt-1">{errors.url}</p>}
                                        </div>
                                    )}

                                    <div>
                                        <Label htmlFor="display_name">Display Name</Label>
                                        <Input
                                            id="display_name"
                                            value={data.display_name}
                                            onChange={(e) => handleDisplayNameChange(e.target.value)}
                                            placeholder="Font Display Name"
                                        />
                                        {errors.display_name && <p className="text-red-500 text-sm mt-1">{errors.display_name}</p>}
                                    </div>

                                    <div>
                                        <Label htmlFor="name">Font Slug</Label>
                                        <Input
                                            id="name"
                                            value={data.name}
                                            onChange={(e) => setData('name', e.target.value)}
                                            placeholder="font-slug"
                                        />
                                        <p className="text-sm text-gray-500 mt-1">
                                            URL-friendly identifier for the font
                                        </p>
                                        {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name}</p>}
                                    </div>

                                    <div>
                                        <Label htmlFor="family_name">CSS Font Family</Label>
                                        <Input
                                            id="family_name"
                                            value={data.family_name}
                                            onChange={(e) => setData('family_name', e.target.value)}
                                            placeholder="Font Family Name for CSS"
                                        />
                                        {errors.family_name && <p className="text-red-500 text-sm mt-1">{errors.family_name}</p>}
                                    </div>

                                    <div>
                                        <Label htmlFor="description">Description</Label>
                                        <Textarea
                                            id="description"
                                            value={data.description}
                                            onChange={(e) => setData('description', e.target.value)}
                                            placeholder="Brief description of the font..."
                                            rows={3}
                                        />
                                        {errors.description && <p className="text-red-500 text-sm mt-1">{errors.description}</p>}
                                    </div>

                                    <div>
                                        <Label htmlFor="preview_text">Preview Text</Label>
                                        <Input
                                            id="preview_text"
                                            value={data.preview_text}
                                            onChange={(e) => {
                                                setData('preview_text', e.target.value);
                                                setPreviewText(e.target.value);
                                            }}
                                            placeholder="The quick brown fox jumps over the lazy dog"
                                        />
                                        {errors.preview_text && <p className="text-red-500 text-sm mt-1">{errors.preview_text}</p>}
                                    </div>

                                    <div>
                                        <Label htmlFor="sort_order">Sort Order</Label>
                                        <Input
                                            id="sort_order"
                                            type="number"
                                            min="0"
                                            value={data.sort_order}
                                            onChange={(e) => setData('sort_order', parseInt(e.target.value) || 0)}
                                        />
                                        {errors.sort_order && <p className="text-red-500 text-sm mt-1">{errors.sort_order}</p>}
                                    </div>

                                    {(data.type === 'local' || data.type === 'uploaded') && (
                                        <div className="space-y-4 p-4 border rounded-lg bg-slate-50">
                                            <h4 className="font-medium text-slate-900">Font Conversion Options</h4>

                                            <div className="flex items-center space-x-2">
                                                <Checkbox
                                                    id="auto_convert_to_webfont"
                                                    checked={data.auto_convert_to_webfont}
                                                    onCheckedChange={(checked: boolean) => setData('auto_convert_to_webfont', checked)}
                                                />
                                                <Label htmlFor="auto_convert_to_webfont">
                                                    Auto-convert to web fonts
                                                </Label>
                                            </div>

                                            {data.auto_convert_to_webfont && (
                                                <div>
                                                    <Label>Output Formats</Label>
                                                    <div className="mt-2 space-y-2">
                                                        {['woff', 'woff2', 'eot', 'svg'].map((format) => (
                                                            <div key={format} className="flex items-center space-x-2">
                                                                <input
                                                                    type="checkbox"
                                                                    id={`format_${format}`}
                                                                    checked={data.conversion_options.includes(format)}
                                                                    onChange={(e) => {
                                                                        const options = [...data.conversion_options];
                                                                        if (e.target.checked) {
                                                                            options.push(format);
                                                                        } else {
                                                                            const index = options.indexOf(format);
                                                                            if (index > -1) options.splice(index, 1);
                                                                        }
                                                                        setData('conversion_options', options);
                                                                    }}
                                                                    className="rounded border-gray-300"
                                                                />
                                                                <Label htmlFor={`format_${format}`} className="text-sm font-normal">
                                                                    {format.toUpperCase()}
                                                                </Label>
                                                            </div>
                                                        ))}
                                                    </div>
                                                    <p className="text-xs text-slate-600 mt-2">
                                                        Select which web font formats to generate. WOFF2 is recommended for modern browsers.
                                                    </p>
                                                </div>
                                            )}

                                            {fontWithConversion.converted_files && Object.keys(fontWithConversion.converted_files).length > 0 && (
                                                <div>
                                                    <Label>Converted Files</Label>
                                                    <div className="mt-2 text-sm text-slate-600">
                                                        {Object.entries(fontWithConversion.converted_files).map(([format]) => (
                                                            <div key={format} className="flex justify-between">
                                                                <span>{format.toUpperCase()}:</span>
                                                                <span className="text-green-600">✓ Available</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    <div className="flex items-center space-x-2">
                                        <Checkbox
                                            id="is_active"
                                            checked={data.is_active}
                                            onCheckedChange={(checked: boolean) => setData('is_active', checked)}
                                        />
                                        <Label htmlFor="is_active">Active</Label>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* RTL Support Section */}
                            <Card>
                                <CardHeader>
                                    <CardTitle>RTL Support</CardTitle>
                                    <CardDescription>
                                        Configure right-to-left language support
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="flex items-center space-x-2">
                                        <Checkbox
                                            id="is_rtl"
                                            checked={data.is_rtl}
                                            onCheckedChange={(checked: boolean) => handleRtlChange(checked)}
                                        />
                                        <Label htmlFor="is_rtl">Enable RTL Support</Label>
                                    </div>

                                    {data.is_rtl && (
                                        <div className="space-y-4 p-4 border rounded-lg bg-blue-50">
                                            <div>
                                                <Label htmlFor="language">Language</Label>
                                                <Input
                                                    id="language"
                                                    value={data.language}
                                                    onChange={(e) => setData('language', e.target.value)}
                                                    placeholder="sindhi"
                                                />
                                                {errors.language && <p className="text-red-500 text-sm mt-1">{errors.language}</p>}
                                            </div>

                                            <div>
                                                <Label htmlFor="text_direction">Text Direction</Label>
                                                <Select value={data.text_direction} onValueChange={(value: 'ltr' | 'rtl' | 'auto') => setData('text_direction', value)}>
                                                    <SelectTrigger>
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="ltr">Left to Right (LTR)</SelectItem>
                                                        <SelectItem value="rtl">Right to Left (RTL)</SelectItem>
                                                        <SelectItem value="auto">Auto-detect</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                {errors.text_direction && <p className="text-red-500 text-sm mt-1">{errors.text_direction}</p>}
                                            </div>

                                            <div>
                                                <Label htmlFor="sample_text_rtl">RTL Sample Text</Label>
                                                <Input
                                                    id="sample_text_rtl"
                                                    value={data.sample_text_rtl}
                                                    onChange={(e) => setData('sample_text_rtl', e.target.value)}
                                                    placeholder="سنڌي ٻولي جو نمونو"
                                                    style={{ direction: 'rtl', textAlign: 'right' }}
                                                />
                                                <p className="text-sm text-gray-500 mt-1">
                                                    Sample text in the RTL language for preview
                                                </p>
                                                {errors.sample_text_rtl && <p className="text-red-500 text-sm mt-1">{errors.sample_text_rtl}</p>}
                                            </div>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </div>

                        {/* Preview */}
                        <div className="space-y-8">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Preview</CardTitle>
                                    <CardDescription>
                                        See how your font will look
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-4">
                                        {/* LTR Preview */}
                                        <div
                                            className="p-4 border rounded-lg bg-gray-50"
                                            style={{ fontFamily: data.family_name }}
                                        >
                                            <div className="text-sm text-gray-600 mb-2">
                                                LTR Preview: {data.family_name}
                                            </div>
                                            <div className="text-lg leading-relaxed">
                                                {previewText}
                                            </div>
                                        </div>

                                        {/* RTL Preview */}
                                        {data.is_rtl && data.sample_text_rtl && (
                                            <div
                                                className="p-4 border rounded-lg bg-blue-50"
                                                style={{
                                                    fontFamily: data.family_name,
                                                    direction: 'rtl',
                                                    textAlign: 'right'
                                                }}
                                            >
                                                <div className="text-sm text-gray-600 mb-2" style={{ direction: 'ltr', textAlign: 'left' }}>
                                                    RTL Preview: {data.family_name}
                                                </div>
                                                <div className="text-lg leading-relaxed">
                                                    {data.sample_text_rtl}
                                                </div>
                                            </div>
                                        )}

                                        <div className="text-xs text-gray-500 space-y-1">
                                            <div>Display Name: {data.display_name}</div>
                                            <div>Slug: {data.name}</div>
                                            <div>Type: {data.type.replace('_', ' ')}</div>
                                            <div>Status: {data.is_active ? 'Active' : 'Inactive'}</div>
                                            {data.is_rtl && (
                                                <>
                                                    <div>RTL Support: Enabled</div>
                                                    <div>Language: {data.language}</div>
                                                    <div>Text Direction: {data.text_direction.toUpperCase()}</div>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            <div className="flex gap-2">
                                <Button type="submit" disabled={processing} className="flex-1">
                                    {processing ? 'Updating...' : 'Update Font'}
                                </Button>
                                <Link href={route('admin.fonts.index')}>
                                    <Button type="button" variant="outline">
                                        Cancel
                                    </Button>
                                </Link>
                            </div>
                        </div>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}
