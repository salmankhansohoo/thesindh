import type { MediaLibraryItem } from '@/components/Media/MediaLibraryModal';

export type Translate = (key: string, fallback?: string, replacements?: Record<string, string>) => string;

/** An entry of this site that articles can link to. */
export interface LinkableEntry {
    id: number;
    type: string;
    type_name: string;
    title: string;
    url: string;
    scheduled: boolean;
}

export interface SourceAuthor {
    family?: string;
    given?: string;
}

/** A book, article, manuscript, web page or interview (CSL-JSON; App\Models\Source). */
export interface Source {
    id: number;
    type: string;
    title: string;
    /** Short form shown in the text: "Lambrick 1964". */
    label: string;
    citation: { author?: SourceAuthor[] } & Record<string, unknown>;
    /** The full bibliography line. */
    reference: string;
}

export interface CitationChoice {
    sourceId: number;
    label: string;
    locator: string;
}

/** What the editor's blocks need from the page around them. Each resolves null when cancelled. */
export interface EditorServices {
    t: Translate;
    /** Opens the media library. */
    pickMedia: () => Promise<MediaLibraryItem | null>;
    /** Asks for a footnote's text; an empty text means the note should be removed. */
    editNote: (note?: string) => Promise<string | null>;
    pickSource: (current?: { sourceId: number; locator: string }) => Promise<CitationChoice | null>;
    pickEntry: () => Promise<LinkableEntry | null>;
}
