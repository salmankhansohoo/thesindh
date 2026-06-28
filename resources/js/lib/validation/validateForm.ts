import {
  isPresent,
  isValidEmail,
  isValidUrl,
  maxLength,
  minLength,
} from './validators';
import { fieldLabel } from './messages';
import type {
  FieldRule,
  ValidateFormResult,
  ValidationErrors,
  ValidationRule,
  ValidationTranslator,
} from './types';

function messageForRule(
  translate: ValidationTranslator,
  field: string,
  label: string,
  rule: ValidationRule,
): string {
  if (rule === 'required') {
    return translate('required', `Please enter your ${label}.`, { field: label });
  }
  if (rule === 'email') {
    return translate('email', 'Please enter a valid email address.');
  }
  if (rule === 'url') {
    return translate('url', 'Please enter a valid website URL.');
  }
  if (typeof rule === 'object' && rule.type === 'min') {
    return translate('min', `${label} must be at least ${rule.value} characters.`, {
      field: label,
      min: rule.value,
    });
  }
  if (typeof rule === 'object' && rule.type === 'max') {
    return translate('max', `${label} cannot exceed ${rule.value} characters.`, {
      field: label,
      max: rule.value,
    });
  }

  return translate('failed', 'Please fix the errors below.');
}

function runRule(value: unknown, rule: ValidationRule, optional: boolean): boolean {
  if (rule === 'required') {
    return isPresent(value);
  }
  if (rule === 'email') {
    if (!isPresent(value)) return optional;
    return isValidEmail(value);
  }
  if (rule === 'url') {
    if (!isPresent(value)) return optional;
    return isValidUrl(value);
  }
  if (typeof rule === 'object' && rule.type === 'min') {
    if (!isPresent(value)) return optional;
    return minLength(value, rule.value);
  }
  if (typeof rule === 'object' && rule.type === 'max') {
    if (!isPresent(value)) return optional;
    return maxLength(value, rule.value);
  }

  return true;
}

export function validateForm<T extends string>(
  values: Record<string, unknown>,
  fieldRules: FieldRule<T>[],
  translate: ValidationTranslator,
): ValidateFormResult<T> {
  const errors: ValidationErrors<T> = {};

  for (const fieldRule of fieldRules) {
    if (fieldRule.when && !fieldRule.when(values)) {
      continue;
    }

    const value = values[fieldRule.field];
    const label = fieldLabel(translate, fieldRule.labelKey ?? fieldRule.field);

    for (const rule of fieldRule.rules) {
      const ok = runRule(value, rule, Boolean(fieldRule.optional));
      if (!ok) {
        errors[fieldRule.field] = messageForRule(translate, fieldRule.field, label, rule);
        break;
      }
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function touchAllFields<T extends string>(fields: FieldRule<T>[]): Record<T, boolean> {
  return fields.reduce((acc, rule) => {
    acc[rule.field] = true;
    return acc;
  }, {} as Record<T, boolean>);
}
