/**
 * Helper function to safely get translation values
 */
export function getTranslation(
    translations: Record<string, unknown> | undefined,
    key: string,
    fallback: string = ''
): string {
    if (!translations) return fallback;

    // Handle nested keys like 'admin.user.login'
    const keys = key.split('.');
    let value: unknown = translations;

    for (const k of keys) {
        if (value && typeof value === 'object' && k in value) {
            value = (value as Record<string, unknown>)[k];
        } else {
            return fallback;
        }
    }

    return typeof value === 'string' ? value : fallback;
}

/**
 * Localize numbers to Sindhi (sd) numerals if needed
 */
export function formatNumber(
    num: number | string,
    lang: string = 'en'
): string {
    const str = num.toString();
    if (lang !== 'sd') return str;

    const numerals: Record<string, string> = {
        '0': '٠', '1': '١', '2': '٢', '3': '٣', '4': '٤',
        '5': '٥', '6': '٦', '7': '٧', '8': '٨', '9': '٩'
    };

    return str.replace(/[0-9]/g, m => (numerals as Record<string, string>)[m] || m);
}
