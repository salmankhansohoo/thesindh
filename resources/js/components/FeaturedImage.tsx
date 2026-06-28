import React, { useState } from 'react';
import { FilePond, registerPlugin } from 'react-filepond';
import type { FilePondErrorDescription, FilePondFile } from 'filepond';
import FilePondPluginImagePreview from 'filepond-plugin-image-preview';
import FilePondPluginFileValidateType from 'filepond-plugin-file-validate-type';
import FilePondPluginFileValidateSize from 'filepond-plugin-file-validate-size';
import 'filepond/dist/filepond.min.css';
import 'filepond-plugin-image-preview/dist/filepond-plugin-image-preview.css';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Image, X } from 'lucide-react';
import { toast } from 'sonner';
import MediaLibraryModal, { type MediaLibraryItem } from '@/components/Media/MediaLibraryModal';

registerPlugin(
  FilePondPluginImagePreview,
  FilePondPluginFileValidateType,
  FilePondPluginFileValidateSize
);

interface FeaturedImageProps {
  value: string | null;
  onChange: (value: string | null) => void;
  required?: boolean;
  error?: string;
  /** When true, do not toast on media-library pick (parent may save + toast). */
  quietLibrarySelect?: boolean;
}

/** Clicks on FilePond controls (remove, abort, …) must not open the media library. */
function isFilePondControlClick(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(
    target.closest('.filepond--file-action-button') ||
      target.closest('.filepond--action-abort-item-processing') ||
      target.closest('.filepond--action-retry-item-processing') ||
      target.closest('.filepond--action-revert-item-processing'),
  );
}

function csrfHeader(): Record<string, string> {
  const token = typeof document !== 'undefined' ? document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '' : '';
  return {
    'X-CSRF-TOKEN': token,
    Accept: 'application/json',
  };
}

/**
 * Values we can show with a plain &lt;img src&gt;.
 * Do NOT pass these to FilePond as `files` — FilePond treats `source` as a server id and issues bogus GETs like `/edit?load=…`.
 */
function isRenderableImageUrl(url: string | null): url is string {
  if (!url || typeof url !== 'string') return false;
  const u = url.trim();
  if (u.startsWith('blob:')) return false;
  return (
    u.startsWith('http://') ||
    u.startsWith('https://') ||
    (u.startsWith('/') && !u.startsWith('//'))
  );
}

/** Laravel `apiUpload` returns JSON `{ success, data: { url } }`; FilePond passes the raw body string to onload. */
function parseFeaturedUploadResponse(response: string): string {
  const trimmed = response.trim();
  try {
    const data = JSON.parse(trimmed) as { success?: boolean; data?: { url?: string }; message?: string };
    if (data.success && data.data?.url) {
      return data.data.url;
    }
    throw new Error(data.message || 'Upload failed');
  } catch (e) {
    if (
      trimmed.startsWith('http://') ||
      trimmed.startsWith('https://') ||
      (trimmed.startsWith('/') && !trimmed.startsWith('//'))
    ) {
      return trimmed;
    }
    if (e instanceof SyntaxError) {
      throw new Error('Invalid response from server');
    }
    throw e;
  }
}

export default function FeaturedImage({
  value,
  onChange,
  required = false,
  error,
  quietLibrarySelect = false,
}: FeaturedImageProps) {
  const [mediaOpen, setMediaOpen] = useState(false);
  const showImagePreview = isRenderableImageUrl(value);

  const handleLibrarySelect = (item: MediaLibraryItem) => {
    onChange(item.url);
    setMediaOpen(false);
    if (!quietLibrarySelect) {
      toast.success('Featured image selected');
    }
  };

  /** Open library from click. Uses capture so FilePond does not swallow the event (allowBrowse is false; drop still works). */
  const openMediaFromDropZoneCapture = (e: React.MouseEvent) => {
    const t = e.target as HTMLElement | null;
    if (t?.closest('button[aria-label="Remove featured image"]')) return;
    if (isFilePondControlClick(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    setMediaOpen(true);
  };

  return (
    <Card>
      <CardContent className="space-y-4">
        <div
          className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          role="button"
          tabIndex={0}
          onClickCapture={openMediaFromDropZoneCapture}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setMediaOpen(true);
            }
          }}
        >
          {showImagePreview ? (
            <div className="relative group mx-auto flex max-h-[280px] min-h-[160px] w-full max-w-[280px] aspect-square items-center justify-center rounded-lg border-2 border-dashed border-blue-300 bg-muted p-2 overflow-hidden">
              <img
                src={value}
                alt=""
                className="max-h-full max-w-full object-contain"
                loading="lazy"
                decoding="async"
              />
              <div className="pointer-events-none absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/10" />
              <button
                type="button"
                className="absolute right-2 top-2 z-10 rounded-full border bg-background/95 p-1.5 shadow-sm pointer-events-auto hover:bg-muted"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange(null);
                }}
                aria-label="Remove featured image"
              >
                <X className="h-4 w-4" />
              </button>
              <p className="pointer-events-none absolute bottom-2 left-2 right-2 text-center text-xs font-medium text-white drop-shadow-md opacity-0 transition-opacity group-hover:opacity-100">
                Click to replace from library
              </p>
            </div>
          ) : (
            <FilePond
              key="pond-empty"
              files={[]}
              allowMultiple={false}
              allowBrowse={false}
              allowImagePreview={true}
              allowRevert={false}
              acceptedFileTypes={['image/*']}
              maxFileSize="5MB"
              labelIdle={
                '<div class="flex flex-col items-center justify-center text-center h-full">' +
                '<div class="text-lg font-medium">Drop image to upload</div>' +
                '<span class="text-sm text-gray-500 mt-1">or click to choose from media library</span>' +
                '<div class="text-xs text-gray-400 mt-2">JPG, PNG, WebP, GIF • Max 5MB</div>' +
                '</div>'
              }
              onupdatefiles={(fileItems) => {
                if (fileItems.length === 0) {
                  onChange(null);
                }
              }}
              onremovefile={() => {
                onChange(null);
              }}
              onprocessfile={(err: FilePondErrorDescription | null, file: FilePondFile) => {
                if (err) {
                  console.error('Featured image upload error', err, file);
                }
              }}
              stylePanelAspectRatio="1"
              imagePreviewHeight={200}
              className="rounded-lg border-2 border-dashed border-blue-300 hover:border-blue-400 transition-colors bg-blue-50 pointer-events-auto"
              required={required}
              credits={false}
              name="file"
              server={{
                process: {
                  url: '/api/media/upload',
                  method: 'POST',
                  withCredentials: true,
                  headers: csrfHeader(),
                  onload: (response: string) => {
                    try {
                      const url = parseFeaturedUploadResponse(response);
                      onChange(url);
                      toast.success('Image uploaded');
                      return url;
                    } catch (e) {
                      const msg = e instanceof Error ? e.message : 'Upload failed';
                      toast.error(msg);
                      throw e;
                    }
                  },
                  onerror: (responseBody: string) => {
                    let msg = 'Upload failed';
                    try {
                      const data = JSON.parse(responseBody) as { message?: string; errors?: Record<string, string[]> };
                      msg = data.message || (data.errors ? Object.values(data.errors).flat().join(' ') : msg);
                    } catch {
                      if (responseBody) msg = responseBody;
                    }
                    toast.error(msg);
                    return msg;
                  },
                },
              }}
            />
          )}
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        <div className="p-4 bg-gray-50 rounded-lg">
          <h4 className="font-medium mb-2">Image Guidelines</h4>
          <ul className="text-sm text-gray-600 space-y-1">
            <li>• High resolution (1200×1200px minimum)</li>
            <li>• Square format recommended</li>
            <li>• Keep file size under 5MB</li>
            <li>• Drag a file onto the area to upload it, or click to pick from the media library</li>
          </ul>
        </div>

        <MediaLibraryModal open={mediaOpen} onOpenChange={setMediaOpen} onSelect={handleLibrarySelect} />
      </CardContent>
    </Card>
  );
}
