/**
 * Font format enum - matches the PHP FontFormat enum
 * Centralizes font format constants across the frontend
 */
export enum FontFormat {
    TTF = 'ttf',
    OTF = 'otf',
    WOFF = 'woff',
    WOFF2 = 'woff2',
    SVG = 'svg',
    EOT = 'eot',
}

/**
 * FontFormat utility class with helper methods
 */
export class FontFormatUtils {
    /**
     * Get formats supported for input (upload)
     */
    static inputFormats(): string[] {
        return [FontFormat.TTF, FontFormat.OTF];
    }

    /**
     * Get formats supported for output (conversion)
     */
    static outputFormats(): string[] {
        return [FontFormat.WOFF, FontFormat.WOFF2, FontFormat.SVG, FontFormat.EOT];
    }

    /**
     * Get all supported formats
     */
    static allFormats(): string[] {
        return [
            FontFormat.TTF,
            FontFormat.OTF,
            FontFormat.WOFF,
            FontFormat.WOFF2,
            FontFormat.SVG,
            FontFormat.EOT,
        ];
    }

    /**
     * Get recommended formats for web use
     */
    static recommendedFormats(): string[] {
        return [FontFormat.WOFF, FontFormat.WOFF2];
    }

    /**
     * Get format display name
     */
    static getDisplayName(format: FontFormat): string {
        const displayNames: Record<FontFormat, string> = {
            [FontFormat.TTF]: 'TrueType Font',
            [FontFormat.OTF]: 'OpenType Font',
            [FontFormat.WOFF]: 'Web Open Font Format',
            [FontFormat.WOFF2]: 'Web Open Font Format 2.0',
            [FontFormat.SVG]: 'Scalable Vector Graphics Font',
            [FontFormat.EOT]: 'Embedded OpenType',
        };
        return displayNames[format];
    }

    /**
     * Get format description
     */
    static getDescription(format: FontFormat): string {
        const descriptions: Record<FontFormat, string> = {
            [FontFormat.TTF]: 'Standard desktop font format',
            [FontFormat.OTF]: 'Advanced desktop font format with extended features',
            [FontFormat.WOFF]: 'Compressed web font format with wide browser support',
            [FontFormat.WOFF2]: 'Latest compressed web font format with best compression',
            [FontFormat.SVG]: 'Vector-based font format for legacy iOS and special cases',
            [FontFormat.EOT]: 'Legacy web font format for Internet Explorer',
        };
        return descriptions[format];
    }

    /**
     * Check if format is input format
     */
    static isInputFormat(format: FontFormat): boolean {
        return this.inputFormats().includes(format);
    }

    /**
     * Check if format is output format
     */
    static isOutputFormat(format: FontFormat): boolean {
        return this.outputFormats().includes(format);
    }

    /**
     * Check if format is recommended for web use
     */
    static isRecommended(format: FontFormat): boolean {
        return this.recommendedFormats().includes(format);
    }
}

/**
 * Legacy constant object for backward compatibility
 * @deprecated Use FontFormat enum instead
 */
export const FONT_FORMATS = {
    TTF: FontFormat.TTF,
    OTF: FontFormat.OTF,
    WOFF: FontFormat.WOFF,
    WOFF2: FontFormat.WOFF2,
    SVG: FontFormat.SVG,
    EOT: FontFormat.EOT,
} as const;
