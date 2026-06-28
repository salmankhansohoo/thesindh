import * as Dialog from '@radix-ui/react-dialog';
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  allowSetImageDimensions$,
  closeImageDialog$,
  editorRootElementRef$,
  imageDialogState$,
  saveImage$,
  useCellValues,
  usePublisher,
  useTranslation,
} from '@mdxeditor/editor';
import { ImageIcon } from 'lucide-react';
import MediaLibraryModal, { type MediaLibraryItem } from '@/components/Media/MediaLibraryModal';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/**
 * Replaces MDXEditor’s default image dialog: no native “Choose file” — opens the media library instead.
 * URL / alt / title fields stay available; {@link imagePlugin}’s upload handler still handles drag‑drop & paste.
 */
export function MdxEditorMediaImageDialog() {
  const [mediaOpen, setMediaOpen] = useState(false);
  const [state, editorRootElementRef, allowSetImageDimensions] = useCellValues(
    imageDialogState$,
    editorRootElementRef$,
    allowSetImageDimensions$,
  );
  const saveImage = usePublisher(saveImage$);
  const closeImageDialog = usePublisher(closeImageDialog$);
  const t = useTranslation();

  const { register, handleSubmit, setValue, reset } = useForm({
    values: state.type === 'editing' ? state.initialValues : {},
  });

  const resetFormState = () => {
    reset({ src: '', title: '', altText: '', width: undefined, height: undefined });
  };

  const applyLibraryItem = (item: MediaLibraryItem) => {
    setValue('src', item.url, { shouldDirty: true });
    const alt = item.alt?.trim() || item.original_name || item.name;
    if (alt) {
      setValue('altText', alt.replace(/[\[\]\(\)]/g, '').slice(0, 500), { shouldDirty: true });
    }
    setMediaOpen(false);
  };

  if (state.type === 'inactive') {
    return null;
  }

  return (
    <>
      <Dialog.Root
        open
        onOpenChange={(open) => {
          if (!open) {
            closeImageDialog();
            resetFormState();
          }
        }}
      >
        <Dialog.Portal container={editorRootElementRef?.current ?? undefined}>
          <Dialog.Overlay
            className={cn(
              'fixed inset-0 z-40 bg-black/60',
              'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
            )}
          />
          <Dialog.Content
            className={cn(
              'fixed left-1/2 top-1/2 z-40 w-full max-w-md -translate-x-1/2 -translate-y-1/2',
              'rounded-lg border border-border bg-background p-6 shadow-lg',
              'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
              'data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
            )}
            onOpenAutoFocus={(e) => e.preventDefault()}
          >
            <Dialog.Title className="text-lg font-semibold">
              {t('uploadImage.dialogTitle', 'Insert image')}
            </Dialog.Title>
            <form
              className="mt-4 space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                e.stopPropagation();
                void handleSubmit((vals) => {
                  saveImage(vals);
                  resetFormState();
                })();
              }}
            >
              <div className="space-y-2">
                <span className="text-sm font-medium">
                  {t('uploadImage.uploadInstructions', 'Image from media library')}
                </span>
                <Button type="button" variant="outline" className="w-full gap-2" onClick={() => setMediaOpen(true)}>
                  <ImageIcon className="h-4 w-4 shrink-0" />
                  Choose from media library
                </Button>
                <p className="text-xs text-muted-foreground">Upload new assets inside the library, then select one here.</p>
              </div>

              <div className="space-y-2">
                <label htmlFor="mdx-img-src" className="text-sm font-medium">
                  {t('uploadImage.addViaUrlInstructions', 'Or image URL')}
                </label>
                <input
                  id="mdx-img-src"
                  type="url"
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  placeholder="https://…"
                  {...register('src')}
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="mdx-img-alt" className="text-sm font-medium">
                  {t('uploadImage.alt', 'Alt')}
                </label>
                <input
                  id="mdx-img-alt"
                  type="text"
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  {...register('altText')}
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="mdx-img-title" className="text-sm font-medium">
                  {t('uploadImage.title', 'Title')}
                </label>
                <input
                  id="mdx-img-title"
                  type="text"
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  {...register('title')}
                />
              </div>

              {allowSetImageDimensions ? (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <label htmlFor="mdx-img-w" className="text-sm font-medium">
                      {t('uploadImage.width', 'Width')}
                    </label>
                    <input
                      id="mdx-img-w"
                      type="number"
                      min={0}
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      {...register('width')}
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="mdx-img-h" className="text-sm font-medium">
                      {t('uploadImage.height', 'Height')}
                    </label>
                    <input
                      id="mdx-img-h"
                      type="number"
                      min={0}
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      {...register('height')}
                    />
                  </div>
                </div>
              ) : null}

              <div className="flex justify-end gap-2 pt-2">
                <Dialog.Close asChild>
                  <button
                    type="button"
                    className="inline-flex h-9 items-center justify-center rounded-md border border-input bg-background px-4 text-sm font-medium shadow-sm hover:bg-accent hover:text-accent-foreground"
                  >
                    {t('dialogControls.cancel', 'Cancel')}
                  </button>
                </Dialog.Close>
                <button
                  type="submit"
                  className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                >
                  {t('dialogControls.save', 'Save')}
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <MediaLibraryModal open={mediaOpen} onOpenChange={setMediaOpen} onSelect={applyLibraryItem} />
    </>
  );
}
