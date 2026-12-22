import type { MediaLibraryItem } from '@/components/Media/MediaLibraryModal';

export type Translate = (key: string, fallback?: string, replacements?: Record<string, string>) => string;

/** What the editor's blocks need from the page around them. */
export interface EditorServices {
    t: Translate;
    /** Opens the media library; resolves the chosen file, or null when closed. */
    pickMedia: () => Promise<MediaLibraryItem | null>;
}
