import React, { useState, useEffect, useId } from 'react';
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
    css_rule?: string;
}

interface Props {
    languages: Language[];
    availableFonts?: Font[];
}

interface FontOption {
    value: string;
    label: string;
    type: string;
    css_rule?: string;
}

// ---------------------------------------------------------------------------
// FontSelect — defined at module level so React never remounts it on re-render
// ---------------------------------------------------------------------------
interface FontSelectProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
    description?: string;
    allFontOptions: FontOption[];
    previewText: string;
    isRtl?: boolean;
}

function FontSelect({ label, value, onChange, placeholder, description, allFontOptions, previewText, isRtl }: FontSelectProps) {
    // useId generates a stable unique ID per instance — strip colons for valid CSS selectors
    const uid = useId().replace(/:/g, '');
    const largeId = `fpl-${uid}`;
    const smallId = `fps-${uid}`;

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
                <SelectContent className="max-h-64">
                    <SelectItem value="default">Default (inherit from system)</SelectItem>
                    {allFontOptions.map((font) => (
                        <SelectItem key={font.value} value={font.value}>
                            <span className="text-sm">{font.label}</span>
                            <Badge variant="outline" className="text-xs">{font.type}</Badge>
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            {value && value !== 'default' && (() => {
                // Find the @font-face CSS rule for the selected font (if it's a custom/uploaded font)
                const fontFaceCSS = allFontOptions.find(f => f.value === value)?.css_rule ?? '';
                return (
                <>
                    {/* Inline @font-face + ID selector together so the font is registered
                        at the same time as the rule that uses it — no useEffect timing gap.
                        ID specificity (0,1,0,0) beats .lang-sd * (0,0,1,1) even with !important */}
                    <style>{`${fontFaceCSS}\n#${largeId},#${smallId}{font-family:${JSON.stringify(value)}!important}`}</style>
                    <div className="rounded-md border bg-muted/30 px-4 py-3 space-y-1">
                        <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Preview</p>
                        <div
                            id={largeId}
                            style={{
                                direction: isRtl ? 'rtl' : 'ltr',
                                textAlign: isRtl ? 'right' : 'left',
                                fontSize: '1.5rem',
                                lineHeight: '2',
                            }}
                        >
                            {previewText}
                        </div>
                        <div
                            id={smallId}
                            style={{
                                direction: isRtl ? 'rtl' : 'ltr',
                                textAlign: isRtl ? 'right' : 'left',
                                fontSize: '0.9rem',
                                lineHeight: '1.6',
                                opacity: 0.7,
                            }}
                        >
                            {previewText} — {previewText}
                        </div>
                    </div>
                </>
                );
            })()}
        </div>
    );
}

// ---------------------------------------------------------------------------
// Main modal component
// ---------------------------------------------------------------------------
export default function FontSettingsModal({ languages, availableFonts = [] }: Props) {
    const [isOpen, setIsOpen] = useState(false);
    const [selectedLanguage, setSelectedLanguage] = useState<Language | null>(
        languages.find(lang => lang.is_frontend_default) || languages[0] || null
    );

    const { data, setData, put, processing } = useForm({
        frontend_font_family: selectedLanguage?.frontend_font_family || 'default',
        frontend_body_font_family: selectedLanguage?.frontend_body_font_family || 'default',
        frontend_heading_font_family: selectedLanguage?.frontend_heading_font_family || 'default',
        frontend_links_font_family: selectedLanguage?.frontend_links_font_family || 'default',
    });

    // Update form data when language selection changes
    useEffect(() => {
        if (selectedLanguage) {
            setData({
                frontend_font_family: selectedLanguage.frontend_font_family || 'default',
                frontend_body_font_family: selectedLanguage.frontend_body_font_family || 'default',
                frontend_heading_font_family: selectedLanguage.frontend_heading_font_family || 'default',
                frontend_links_font_family: selectedLanguage.frontend_links_font_family || 'default',
            });
        }
    }, [selectedLanguage, setData]);

    const fontOptions = availableFonts.map((font) => ({
        value: font.family_name,
        label: font.display_name,
        type: font.type,
        css_rule: font.css_rule,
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

    // Only show system fonts for English, custom fonts for other languages
    const isEnglish = selectedLanguage?.code === 'en';
    const allFontOptions = isEnglish
        ? [...systemFonts, ...fontOptions.filter(font => font.type !== 'system')]
        : fontOptions.filter(font => font.type !== 'system');

    // Inject font styles when modal is open
    useEffect(() => {
        if (isOpen && allFontOptions.length > 0) {
            const styleId = 'dynamic-font-previews';
            let styleTag = document.getElementById(styleId) as HTMLStyleElement;
            
            if (!styleTag) {
                styleTag = document.createElement('style');
                styleTag.id = styleId;
                document.head.appendChild(styleTag);
            }
            
            // Collect all CSS rules from custom fonts
            const cssRules = fontOptions
                .filter(f => f.css_rule)
                .map(f => f.css_rule)
                .join('\n\n');
                
            styleTag.innerHTML = cssRules;
            
            return () => {
                // Optional: remove styles when modal closes if desired, 
                // but keeping them cached is usually fine and smoother.
            };
        }
    }, [isOpen, allFontOptions]);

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
            frontend_links_font_family: data.frontend_links_font_family === 'default' ? '' : data.frontend_links_font_family,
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
                    frontend_links_font_family: submitData.frontend_links_font_family || undefined,
                });
            },
            onError: () => {
                toast.error('Failed to update font settings');
            }
        });
    };

    const previewText = selectedLanguage ? getPreviewText(selectedLanguage) : 'Sample Text';
    const isRtl = selectedLanguage?.is_rtl ?? false;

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
                                <CardHeader className="pb-3">
                                    <div className="flex items-start justify-between gap-3">
                                        <CardTitle className="flex items-center gap-2 !text-xs">
                                            <Palette className="h-4 w-4 shrink-0" />
                                            Font Configuration for {selectedLanguage.name}
                                        </CardTitle>
                                        {selectedLanguage.code !== 'en' && (
                                            <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200 shrink-0">
                                                Custom Fonts Only
                                            </Badge>
                                        )}
                                    </div>
                                    <CardDescription className="!text-[11px] font-normal">
                                        {selectedLanguage.code === 'en'
                                            ? 'Set specific fonts for English. System fonts and custom fonts are available.'
                                            : `Set specific fonts for ${selectedLanguage.name}. Only custom/uploaded fonts are shown for better language support.`
                                        }
                                    </CardDescription>
                                    {selectedLanguage.is_rtl && (
                                        <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-400 mt-1">
                                            <span className="shrink-0">⚠️</span>
                                            <span>This is a right-to-left (RTL) language. Ensure selected fonts support RTL text rendering.</span>
                                        </div>
                                    )}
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
                                        allFontOptions={allFontOptions}
                                        previewText={previewText}
                                        isRtl={isRtl}
                                    />

                                    <Separator />

                                    <FontSelect
                                        label="Body Text Font"
                                        value={data.frontend_body_font_family}
                                        onChange={(value) => setData('frontend_body_font_family', value)}
                                        placeholder="Select body font"
                                        description="Used for paragraphs and body content"
                                        allFontOptions={allFontOptions}
                                        previewText={previewText}
                                        isRtl={isRtl}
                                    />

                                    <Separator />

                                    <FontSelect
                                        label="Heading Font"
                                        value={data.frontend_heading_font_family}
                                        onChange={(value) => setData('frontend_heading_font_family', value)}
                                        placeholder="Select heading font"
                                        description="Used for titles and headings (h1, h2, etc.)"
                                        allFontOptions={allFontOptions}
                                        previewText={previewText}
                                        isRtl={isRtl}
                                    />

                                    <Separator />

                                    <FontSelect
                                        label="Links & Buttons Font"
                                        value={data.frontend_links_font_family}
                                        onChange={(value) => setData('frontend_links_font_family', value)}
                                        placeholder="Use General Font (default)"
                                        description="Used for links, buttons, and navigation. Defaults to General Font if not set."
                                        allFontOptions={allFontOptions}
                                        previewText={previewText}
                                        isRtl={isRtl}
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
