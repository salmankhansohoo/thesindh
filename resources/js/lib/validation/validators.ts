const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isPresent(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  return String(value).trim().length > 0;
}

export function isValidEmail(value: unknown): boolean {
  return EMAIL_RE.test(String(value ?? '').trim());
}

export function isValidUrl(value: unknown): boolean {
  const raw = String(value ?? '').trim();
  if (!raw) return true;
  try {
    const url = new URL(raw);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function minLength(value: unknown, min: number): boolean {
  return String(value ?? '').trim().length >= min;
}

export function maxLength(value: unknown, max: number): boolean {
  return String(value ?? '').trim().length <= max;
}
