import React, { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import { AdminLayout } from '@/layouts/AdminLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';

interface Font {
    id?: number;
    name: string;
    display_name: string;
    family_name: string;
    type: 'system' | 'local' | 'uploaded' | 'web_font';
    css_rule?: string;
}

interface FontSettings {
    default_font_family: string;
    body_font_family: string;
    heading_font_family: string;
    load_custom_fonts: boolean;
    font_display_strategy: string;
}

interface Props {
    availableFonts: Font[];
    currentSettings: FontSettings;
}

export default function FontSettings({ availableFonts, currentSettings }: Props) {
    const [previewText, setPreviewText] = useState('The quick brown fox jumps over the lazy dog');

    const { data, setData, put, processing, errors } = useForm({
        default_font_family: currentSettings.default_font_family || '',
        body_font_family: currentSettings.body_font_family || '',
        heading_font_family: currentSettings.heading_font_family || '',
        load_custom_fonts: currentSettings.load_custom_fonts ?? true,
        font_display_strategy: currentSettings.font_display_strategy || 'swap',
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        put(route('admin.settings.fonts.update'), {
            onSuccess: () => {
                toast.success('Font settings updated successfully');
            },
            onError: () => {
                toast.error('Failed to update font settings');
            }
        });
    };

    const getPreviewStyle = (fontFamily: string) => ({
        fontFamily: fontFamily || 'inherit',
    });

    const fontOptions = availableFonts.map(font => ({
        value: font.family_name,
        label: font.display_name,
        type: font.type,
    }));

    // Add system fonts if not already included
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

    return (
        <AdminLayout>
            <Head title="Font Settings" />

            <div className="container mx-auto p-6 max-w-4xl">
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Font Settings</h1>
                        <p className="text-gray-600">Configure font preferences for your website.</p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Font Settings */}
                        <div className="space-y-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Font Selection</CardTitle>
                                    <CardDescription>
                                        Choose the default fonts for different text elements
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div>
                                        <Label htmlFor="default_font_family">Default Font Family</Label>
                                        <Select value={data.default_font_family} onValueChange={(value) => setData('default_font_family', value)}>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select default font" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {allFontOptions.map((font) => (
                                                    <SelectItem key={font.value} value={font.value}>
                                                        <span style={{ fontFamily: font.value }}>
                                                            {font.label} {font.type !== 'system' && `(${font.type})`}
                                                        </span>
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {errors.default_font_family && <p className="text-red-500 text-sm mt-1">{errors.default_font_family}</p>}
                                    </div>

                                    <div>
                                        <Label htmlFor="body_font_family">Body Text Font</Label>
                                        <Select value={data.body_font_family} onValueChange={(value) => setData('body_font_family', value)}>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select body font (inherits from default if empty)" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="">Use Default Font</SelectItem>
                                                {allFontOptions.map((font) => (
                                                    <SelectItem key={font.value} value={font.value}>
                                                        <span style={{ fontFamily: font.value }}>
                                                            {font.label} {font.type !== 'system' && `(${font.type})`}
                                                        </span>
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {errors.body_font_family && <p className="text-red-500 text-sm mt-1">{errors.body_font_family}</p>}
                                    </div>

                                    <div>
                                        <Label htmlFor="heading_font_family">Heading Font</Label>
                                        <Select value={data.heading_font_family} onValueChange={(value) => setData('heading_font_family', value)}>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select heading font (inherits from default if empty)" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="">Use Default Font</SelectItem>
                                                {allFontOptions.map((font) => (
                                                    <SelectItem key={font.value} value={font.value}>
                                                        <span style={{ fontFamily: font.value }}>
                                                            {font.label} {font.type !== 'system' && `(${font.type})`}
                                                        </span>
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {errors.heading_font_family && <p className="text-red-500 text-sm mt-1">{errors.heading_font_family}</p>}
                                    </div>

                                    <Separator />

                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between">
                                            <Label htmlFor="load_custom_fonts">Load Custom Fonts</Label>
                                            <Checkbox
                                                id="load_custom_fonts"
                                                checked={data.load_custom_fonts}
                                                onCheckedChange={(checked: boolean) => setData('load_custom_fonts', checked)}
                                            />
                                        </div>
                                        <p className="text-sm text-gray-500">
                                            Enable loading of custom fonts (uploaded and web fonts)
                                        </p>
                                    </div>

                                    <div>
                                        <Label htmlFor="font_display_strategy">Font Display Strategy</Label>
                                        <Select value={data.font_display_strategy} onValueChange={(value) => setData('font_display_strategy', value)}>
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="auto">Auto</SelectItem>
                                                <SelectItem value="block">Block</SelectItem>
                                                <SelectItem value="swap">Swap (Recommended)</SelectItem>
                                                <SelectItem value="fallback">Fallback</SelectItem>
                                                <SelectItem value="optional">Optional</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <p className="text-sm text-gray-500 mt-1">
                                            Controls how fonts are displayed while loading
                                        </p>
                                        {errors.font_display_strategy && <p className="text-red-500 text-sm mt-1">{errors.font_display_strategy}</p>}
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Font Preview */}
                        <div className="space-y-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Font Preview</CardTitle>
                                    <CardDescription>
                                        Preview how your selected fonts will look
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    <div>
                                        <Label className="text-sm font-medium text-gray-700">Default Font</Label>
                                        <div
                                            className="p-4 border rounded-lg bg-gray-50 mt-2"
                                            style={getPreviewStyle(data.default_font_family)}
                                        >
                                            <p className="text-base">{previewText}</p>
                                        </div>
                                    </div>

                                    <div>
                                        <Label className="text-sm font-medium text-gray-700">Body Font</Label>
                                        <div
                                            className="p-4 border rounded-lg bg-gray-50 mt-2"
                                            style={getPreviewStyle(data.body_font_family || data.default_font_family)}
                                        >
                                            <p className="text-base">{previewText}</p>
                                        </div>
                                    </div>

                                    <div>
                                        <Label className="text-sm font-medium text-gray-700">Heading Font</Label>
                                        <div
                                            className="p-4 border rounded-lg bg-gray-50 mt-2"
                                            style={getPreviewStyle(data.heading_font_family || data.default_font_family)}
                                        >
                                            <h3 className="text-xl font-semibold">{previewText}</h3>
                                        </div>
                                    </div>

                                    <div>
                                        <Label htmlFor="preview_text">Preview Text</Label>
                                        <input
                                            id="preview_text"
                                            type="text"
                                            value={previewText}
                                            onChange={(e) => setPreviewText(e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                                            placeholder="Enter custom preview text..."
                                        />
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </div>

                    <div className="flex justify-end space-x-3">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => window.history.back()}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={processing}
                        >
                            {processing ? 'Saving...' : 'Save Font Settings'}
                        </Button>
                    </div>
                </form>
            </div>
        </AdminLayout>
    );
}
