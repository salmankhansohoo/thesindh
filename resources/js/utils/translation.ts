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
