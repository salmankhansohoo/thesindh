import { useEffect, useId, useMemo, useState } from 'react';
import { useForm } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Settings, Type } from 'lucide-react';
import { type Language } from '@/types';
import { useTranslation } from '@/contexts/LanguageContext';

/** A font from the library, as sent by FontService::assignableFonts(). */
interface LibraryFont {
    id: number;
    display_name: string;
    family_name: string;
    type: string;
    is_rtl?: boolean;
    css_rule?: string;
}

interface Props {
    languages: Language[];
    availableFonts?: LibraryFont[];
}

type FontRole = 'body_font_id' | 'heading_font_id' | 'ui_font_id';

const DEFAULT = 'default';


const previewTexts: Record<string, string> = {
    sd: 'سنڌ جي تهذيب پنج هزار سال پراڻي آهي',
    ur: 'یہ اردو متن کا نمونہ ہے',
    ar: 'هذا نص عربي للمعاينة',
    en: 'The Land of Seven Rivers',
};

function FontPreview({ font, text, isRtl, label }: { font: LibraryFont; text: string; isRtl: boolean; label: string }) {
    // The @font-face rule and the rule that uses it ship together, so the preview never flashes.
    const id = `font-preview-${useId().replace(/:/g, '')}`;

    return (
        <div className="space-y-1 rounded-md border bg-muted/30 px-4 py-3">
            <style>{`${font.css_rule ?? ''}\n#${id}{font-family:${JSON.stringify(font.family_name)},serif}`}</style>
            <p className="text-[10px] tracking-wide text-muted-foreground uppercase">{label}</p>
            <p id={id} dir={isRtl ? 'rtl' : 'ltr'} className="text-2xl leading-[2]">
                {text}
            </p>
        </div>
    );
}

export default function FontSettingsModal({ languages, availableFonts = [] }: Props) {
    const { t } = useTranslation();
    const roles: { key: FontRole; label: string; description: string; defaultLabel: string }[] = [
        {
            key: 'body_font_id',
            label: t('fonts.roles.body', 'Body'),
            description: t('fonts.roles.body_help', 'Paragraphs and all running text. Everything else falls back to this.'),
            defaultLabel: t('fonts.roles.body_default', 'Default font for this script'),
        },
        {
            key: 'heading_font_id',
            label: t('fonts.roles.heading', 'Headings'),
            description: t('fonts.roles.heading_help', 'Page titles and section headings (h1–h6).'),
            defaultLabel: t('fonts.roles.same_as_body', 'Same as body'),
        },
        {
            key: 'ui_font_id',
            label: t('fonts.roles.ui', 'Links & buttons'),
            description: t('fonts.roles.ui_help', 'Navigation, links and buttons.'),
            defaultLabel: t('fonts.roles.same_as_body', 'Same as body'),
        },
    ];
    const [isOpen, setIsOpen] = useState(false);
    const frontendLanguages = languages.filter((language) => language.is_frontend_active);

    // Track the id and read the language from props, so saved values are always the fresh ones.
    const [languageId, setLanguageId] = useState<number | null>(
        (frontendLanguages.find((l) => l.is_frontend_default) ?? frontendLanguages[0])?.id ?? null,
    );
    const language = frontendLanguages.find((l) => l.id === languageId) ?? null;
    const isRtl = Boolean(language?.is_rtl);

    const toFormValue = (id?: number | null) => (id ? String(id) : DEFAULT);
    const { data, setData, put, processing, transform } = useForm({
        body_font_id: toFormValue(language?.body_font_id),
        heading_font_id: toFormValue(language?.heading_font_id),
        ui_font_id: toFormValue(language?.ui_font_id),
    });

    useEffect(() => {
        if (!language) return;
        setData({
            body_font_id: toFormValue(language.body_font_id),
            heading_font_id: toFormValue(language.heading_font_id),
            ui_font_id: toFormValue(language.ui_font_id),
        });
        // Reset only when the chosen language (or its saved fonts) changes.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [language?.id, language?.body_font_id, language?.heading_font_id, language?.ui_font_id, isOpen]);

    // Fonts matching the language's direction first; the rest stay selectable.
    const fonts = useMemo(
        () => [...availableFonts].sort((a, b) => Number(Boolean(b.is_rtl) === isRtl) - Number(Boolean(a.is_rtl) === isRtl)),
        [availableFonts, isRtl],
    );

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!language) return;

        transform((form) => ({
            body_font_id: form.body_font_id === DEFAULT ? null : Number(form.body_font_id),
            heading_font_id: form.heading_font_id === DEFAULT ? null : Number(form.heading_font_id),
            ui_font_id: form.ui_font_id === DEFAULT ? null : Number(form.ui_font_id),
        }));

        put(route('admin.languages.font-settings.update', language.id), {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(t('fonts.saved', 'Fonts saved for :language').replace(':language', language.name));
                setIsOpen(false);
            },
            onError: () => toast.error(t('fonts.save_failed', 'Could not save the font settings')),
        });
    };

    const previewText = previewTexts[language?.code ?? ''] ?? 'Sample text';

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 w-8 p-0" title={t('fonts.settings', 'Frontend font settings')} aria-label={t('fonts.settings', 'Frontend font settings')}>
                    <Settings className="h-4 w-4" />
                </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Type className="h-5 w-5" />
                        {t('fonts.title', 'Frontend fonts')}
                    </DialogTitle>
                    <DialogDescription>
                        {t(
                            'fonts.description',
                            "Choose up to three fonts per language. Anything left on its default follows the body font, and the body font falls back to a good default for the language's script.",
                        )}
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-6">
                    <div className="space-y-2">
                        <Label htmlFor="font-language">{t('fonts.language', 'Language')}</Label>
                        <Select value={languageId ? String(languageId) : ''} onValueChange={(value) => setLanguageId(Number(value))}>
                            <SelectTrigger id="font-language">
                                <SelectValue placeholder={t('fonts.choose_language', 'Choose a language')} />
                            </SelectTrigger>
                            <SelectContent>
                                {frontendLanguages.map((l) => (
                                    <SelectItem key={l.id} value={String(l.id)}>
                                        <span className="flex items-center gap-2">
                                            <span>{l.flag_emoji}</span>
                                            <span>{l.name}</span>
                                            {l.is_rtl && <Badge variant="outline" className="text-xs">RTL</Badge>}
                                            {l.is_frontend_default && <Badge variant="secondary" className="text-xs">{t('fonts.default_language', 'Default')}</Badge>}
                                        </span>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {language && (
                        <form onSubmit={submit} className="space-y-6">
                            {fonts.length === 0 && (
                                <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                                    {t('fonts.empty_library', 'No fonts in the library yet. Add one under Appearance › Fonts.')}
                                </p>
                            )}

                            {roles.map((role, index) => {
                                const selected = fonts.find((f) => String(f.id) === data[role.key]);
                                return (
                                    <div key={role.key} className="space-y-3">
                                        {index > 0 && <Separator />}
                                        <div className="space-y-1">
                                            <Label htmlFor={role.key}>{role.label}</Label>
                                            <p className="text-xs text-muted-foreground">{role.description}</p>
                                        </div>
                                        <Select value={data[role.key]} onValueChange={(value) => setData(role.key, value)}>
                                            <SelectTrigger id={role.key} className="w-full">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent className="max-h-72">
                                                <SelectItem value={DEFAULT}>{role.defaultLabel}</SelectItem>
                                                {fonts.map((font) => (
                                                    <SelectItem key={font.id} value={String(font.id)}>
                                                        <span>{font.display_name}</span>
                                                        {font.is_rtl && <Badge variant="outline" className="ms-2 text-xs">RTL</Badge>}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {selected && <FontPreview font={selected} text={previewText} isRtl={isRtl} label={t('fonts.preview', 'Preview')} />}
                                    </div>
                                );
                            })}

                            <div className="flex justify-end gap-2">
                                <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>
                                    {t('common.cancel', 'Cancel')}
                                </Button>
                                <Button type="submit" disabled={processing}>
                                    {processing ? t('common.saving', 'Saving…') : t('fonts.save', 'Save fonts')}
                                </Button>
                            </div>
                        </form>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
