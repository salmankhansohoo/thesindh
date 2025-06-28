import React, { useState, useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Settings, Type, Palette } from 'lucide-react';
import { type Language } from '@/types';

interface Font {
    id: number;
    name: string;
    display_name: string;
    family_name: string;
    type: 'system' | 'local' | 'uploaded' | 'web_font';
    is_active: boolean;
}

interface Props {
    languages: Language[];
    availableFonts?: Font[];
}

export default function FontSettingsModal({ languages, availableFonts = [] }: Props) {
    const [isOpen, setIsOpen] = useState(false);
    const [selectedLanguage, setSelectedLanguage] = useState<Language | null>(
        languages.find(lang => lang.is_frontend_default) || languages[0] || null
    );

    const { data, setData, put, processing } = useForm({
        frontend_font_family: selectedLanguage?.frontend_font_family || 'default',
        frontend_body_font_family: selectedLanguage?.frontend_body_font_family || 'default',
        frontend_heading_font_family: selectedLanguage?.frontend_heading_font_family || 'default',
    });

    // Update form data when language selection changes
    useEffect(() => {
        if (selectedLanguage) {
            setData({
                frontend_font_family: selectedLanguage.frontend_font_family || 'default',
                frontend_body_font_family: selectedLanguage.frontend_body_font_family || 'default',
                frontend_heading_font_family: selectedLanguage.frontend_heading_font_family || 'default',
            });
        }
    }, [selectedLanguage, setData]);

    const fontOptions = availableFonts.map((font) => ({
        value: font.family_name,
        label: font.display_name,
        type: font.type,
    }));

    // Add system fonts - only for English language
    const systemFonts = [
        { value: 'Arial, sans-serif', label: 'Arial', type: 'system' },
        { value: 'Helvetica, sans-serif', label: 'Helvetica', type: 'system' },
        { value: '"Times New Roman", serif', label: 'Times New Roman', type: 'system' },
        { value: 'Georgia, serif', label: 'Georgia', type: 'system' },
        { value: 'Verdana, sans-serif', label: 'Verdana', type: 'system' },
        { value: '"Courier New", monospace', label: 'Courier New', type: 'system' },
    ];

    // Language-specific dummy preview text for font demonstration
    const getPreviewText = (language: Language) => {
        const previewTexts: { [key: string]: string } = {
            'sd': 'اسان سنڌي آهيون', // "We are Sindhi" in Sindhi
            'ur': 'یہ اردو متن ہے', // "This is Urdu text" in Urdu
            'ar': 'هذا نص عربي', // "This is Arabic text" in Arabic
            'fa': 'این متن فارسی است', // "This is Persian text" in Persian
            'ps': 'دا د پښتو متن دی', // "This is Pashto text" in Pashto
            'en': 'The quick brown fox', // Classic English font test
            'hi': 'यह हिंदी पाठ है', // "This is Hindi text" in Hindi
            'bn': 'এটি বাংলা পাঠ', // "This is Bengali text" in Bengali
        };
        return previewTexts[language.code] || 'Sample Text';
    };

    // Only show system fonts for English, custom fonts for other languages
    const isEnglish = selectedLanguage?.code === 'en';
    const allFontOptions = isEnglish
        ? [...systemFonts, ...fontOptions.filter(font => font.type !== 'system')]
        : fontOptions.filter(font => font.type !== 'system');

    const frontendActiveLanguages = languages.filter(lang => lang.is_frontend_active);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!selectedLanguage) {
            toast.error('Please select a language first');
            return;
        }

        // Convert 'default' values to empty strings for backend (empty strings will be converted to null by Laravel)
        const submitData = {
            frontend_font_family: data.frontend_font_family === 'default' ? '' : data.frontend_font_family,
            frontend_body_font_family: data.frontend_body_font_family === 'default' ? '' : data.frontend_body_font_family,
            frontend_heading_font_family: data.frontend_heading_font_family === 'default' ? '' : data.frontend_heading_font_family,
        };

        // Update the form data to send the converted values
        setData(submitData);

        put(route('admin.languages.font-settings.update', selectedLanguage.id), {
            onSuccess: () => {
                toast.success(`Font settings updated for ${selectedLanguage.name}`);
                setIsOpen(false);
                // Update the selected language data locally
                setSelectedLanguage({
                    ...selectedLanguage,
                    frontend_font_family: submitData.frontend_font_family || undefined,
                    frontend_body_font_family: submitData.frontend_body_font_family || undefined,
                    frontend_heading_font_family: submitData.frontend_heading_font_family || undefined,
                });
            },
            onError: () => {
                toast.error('Failed to update font settings');
            }
        });
    };

    const FontSelect = ({
        label,
        value,
        onChange,
        placeholder,
        description
    }: {
        label: string;
        value: string;
        onChange: (value: string) => void;
        placeholder: string;
        description?: string;
    }) => {
        const previewText = selectedLanguage ? getPreviewText(selectedLanguage) : 'Sample Text';

        return (
            <div className="space-y-2">
                <Label className="text-sm font-medium">{label}</Label>
                {description && (
                    <p className="text-xs text-muted-foreground">{description}</p>
                )}
                <Select value={value} onValueChange={onChange}>
                    <SelectTrigger className="w-full">
                        <SelectValue placeholder={placeholder} />
                    </SelectTrigger>
                    <SelectContent className="max-h-60">
                        <SelectItem value="default">Default (inherit from system)</SelectItem>
                        {allFontOptions.map((font) => (
                            <SelectItem key={font.value} value={font.value}>
                                <div className="flex flex-col w-full gap-1">
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm">{font.label}</span>
                                        <Badge variant="outline" className="text-xs">
                                            {font.type}
                                        </Badge>
                                    </div>
                                    <div
                                        className="text-base text-foreground"
                                        style={{
                                            fontFamily: font.value,
                                            fontWeight: 'normal',
                                            direction: selectedLanguage?.is_rtl ? 'rtl' : 'ltr',
                                            textAlign: selectedLanguage?.is_rtl ? 'right' : 'left',
                                            width: '100%',
                                            lineHeight: '1.2',
                                        }}
                                    >
                                        {previewText}
                                    </div>
                                </div>
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
        );
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button
                    variant="outline"
                    size="sm"
                    className="h-8 w-8 p-0"
                    title="Language Font Settings"
                >
                    <Settings className="h-4 w-4" />
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Type className="h-5 w-5" />
                        Frontend Font Settings
                    </DialogTitle>
                    <DialogDescription>
                        Configure fonts for different languages on the frontend. These settings will apply language-specific typography to enhance readability.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-6">
                    {/* Language Selection */}
                    <div className="space-y-2">
                        <Label className="text-sm font-medium">Select Language</Label>
                        <p className="text-xs text-muted-foreground">
                            {frontendActiveLanguages.find(l => l.code !== 'en')
                                ? 'Custom fonts will be shown for non-English languages. System fonts are available only for English.'
                                : 'Choose a language to configure its font settings.'
                            }
                        </p>
                        <Select
                            value={selectedLanguage?.id.toString() || ''}
                            onValueChange={(value) => {
                                const language = frontendActiveLanguages.find(lang => lang.id.toString() === value);
                                setSelectedLanguage(language || null);
                            }}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Choose a language" />
                            </SelectTrigger>
                            <SelectContent>
                                {frontendActiveLanguages.map((language) => (
                                    <SelectItem key={language.id} value={language.id.toString()}>
                                        <div className="flex items-center gap-2">
                                            <span className="text-base">{language.flag_emoji}</span>
                                            <span>{language.name}</span>
                                            <span className="text-muted-foreground">({language.code})</span>
                                            {language.is_rtl && (
                                                <Badge variant="outline" className="text-xs">RTL</Badge>
                                            )}
                                            {language.is_frontend_default && (
                                                <Badge variant="secondary" className="text-xs">Default</Badge>
                                            )}
                                            {language.code !== 'en' && (
                                                <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700">Custom Fonts</Badge>
                                            )}
                                        </div>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {selectedLanguage && (
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <Card>
                                <CardHeader className="pb-4">
                                    <CardTitle className="flex items-center gap-2 text-base">
                                        <Palette className="h-4 w-4" />
                                        Font Configuration for {selectedLanguage.name}
                                        {selectedLanguage.code !== 'en' && (
                                            <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700">
                                                Custom Fonts Only
                                            </Badge>
                                        )}
                                    </CardTitle>
                                    <CardDescription>
                                        {selectedLanguage.code === 'en'
                                            ? 'Set specific fonts for English. System fonts and custom fonts are available.'
                                            : `Set specific fonts for ${selectedLanguage.name}. Only custom/uploaded fonts are shown for better language support.`
                                        }
                                        {selectedLanguage.is_rtl && (
                                            <span className="block mt-1 text-amber-600">
                                                ⚠️ This is a right-to-left (RTL) language. Ensure selected fonts support RTL text rendering.
                                            </span>
                                        )}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {/* Font availability notice */}
                                    {selectedLanguage.code !== 'en' && allFontOptions.length === 0 && (
                                        <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                                            <div className="flex items-center gap-2 text-amber-800 text-sm">
                                                <span>⚠️</span>
                                                <span className="font-medium">No custom fonts available</span>
                                            </div>
                                            <p className="text-xs text-amber-700 mt-1">
                                                Upload custom fonts that support {selectedLanguage.name} script to see font options here.
                                                System fonts are not shown for non-English languages.
                                            </p>
                                        </div>
                                    )}

                                    {selectedLanguage.code !== 'en' && allFontOptions.length > 0 && (
                                        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                                            <p className="text-xs text-blue-700">
                                                <span className="font-medium">Custom fonts available:</span> {allFontOptions.length} fonts that support {selectedLanguage.name} script.
                                            </p>
                                        </div>
                                    )}

                                    <FontSelect
                                        label="General Font Family"
                                        value={data.frontend_font_family}
                                        onChange={(value) => setData('frontend_font_family', value)}
                                        placeholder="Select general font"
                                        description="Used for general text elements"
                                    />

                                    <Separator />

                                    <FontSelect
                                        label="Body Text Font"
                                        value={data.frontend_body_font_family}
                                        onChange={(value) => setData('frontend_body_font_family', value)}
                                        placeholder="Select body font"
                                        description="Used for paragraphs and body content"
                                    />

                                    <Separator />

                                    <FontSelect
                                        label="Heading Font"
                                        value={data.frontend_heading_font_family}
                                        onChange={(value) => setData('frontend_heading_font_family', value)}
                                        placeholder="Select heading font"
                                        description="Used for titles and headings (h1, h2, etc.)"
                                    />
                                </CardContent>
                            </Card>

                            <div className="flex justify-end gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setIsOpen(false)}
                                >
                                    Cancel
                                </Button>
                                <Button type="submit" disabled={processing}>
                                    {processing ? 'Saving...' : 'Save Font Settings'}
                                </Button>
                            </div>
                        </form>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
