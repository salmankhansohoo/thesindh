import { getTranslation } from '@/utils/translation';
import type { ValidationTranslator } from './types';

export function createValidationTranslator(
  translations?: Record<string, unknown>,
): ValidationTranslator {
  return (key, fallback, params = {}) => {
    let message = getTranslation(translations, `validation.${key}`, fallback);

    Object.entries(params).forEach(([placeholder, value]) => {
      message = message.replace(`:${placeholder}`, String(value));
    });

    return message;
  };
}

export function fieldLabel(
  translate: ValidationTranslator,
  field: string,
  fallback?: string,
): string {
  return translate(
    `fields.${field}`,
    fallback ?? field.replace(/_/g, ' '),
  );
}
