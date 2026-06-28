import React, { lazy, Suspense } from 'react';

const MdxRichTextEditor = lazy(() => import('@/components/MdxRichTextEditor'));

function MdxEditorFallback() {
    return (
        <div
            className="flex min-h-[240px] items-center justify-center rounded-md border bg-muted/30 text-sm text-muted-foreground"
            aria-busy="true"
        >
            Loading editor…
        </div>
    );
}

export interface RichTextareaMarkdownFieldProps {
    value: string;
    onChange: (value: string) => void;
    label?: string;
    error?: string;
}

export default function RichTextareaMarkdownField({ value, onChange, label, error }: RichTextareaMarkdownFieldProps) {
    return (
        <div className="mb-4">
            <Suspense fallback={<MdxEditorFallback />}>
                <MdxRichTextEditor value={value} onChange={onChange} label={label} error={error} showHelperText={false} />
            </Suspense>
        </div>
    );
}
