import type { RichTextEditorProps } from '@/components/editor/rich-text-editor';
import { useTranslation } from '@/contexts/LanguageContext';
import { lazy, Suspense } from 'react';

const RichTextEditor = lazy(() => import('@/components/editor/rich-text-editor'));

/** The article editor, loaded only on screens that use it. */
export default function RichTextField(props: RichTextEditorProps) {
    const { t } = useTranslation();

    return (
        <Suspense
            fallback={
                <div className="flex min-h-72 items-center justify-center rounded-md border bg-muted/30 text-sm text-muted-foreground" aria-busy="true">
                    {t('admin.editor.loading', 'Loading editor…')}
                </div>
            }
        >
            <RichTextEditor {...props} />
        </Suspense>
    );
}
