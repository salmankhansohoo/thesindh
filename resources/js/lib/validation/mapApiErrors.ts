import type { ApiValidationPayload, ValidationErrors } from './types';

export function mapApiErrors<T extends string = string>(
  payload?: ApiValidationPayload | null,
): { formError: string; fieldErrors: ValidationErrors<T> } {
  if (!payload) {
    return { formError: '', fieldErrors: {} };
  }

  const fieldErrors: ValidationErrors<T> = {};
  const rawErrors = payload.errors ?? {};

  Object.entries(rawErrors).forEach(([field, messages]) => {
    const list = Array.isArray(messages) ? messages : [messages];
    const first = list.find(Boolean);
    if (first) {
      fieldErrors[field as T] = String(first);
    }
  });

  const formError =
    payload.message
    ?? payload.error
    ?? (Object.keys(fieldErrors).length === 0
      ? ''
      : Object.values(fieldErrors).join(' '));

  return { formError, fieldErrors };
}

export function firstApiError(payload?: ApiValidationPayload | null): string {
  const { formError, fieldErrors } = mapApiErrors(payload);
  if (formError) return formError;
  const first = Object.values(fieldErrors)[0];
  return first ? String(first) : '';
}
