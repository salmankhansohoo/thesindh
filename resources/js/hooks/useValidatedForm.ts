import { useCallback, useState } from 'react';
import {
  createValidationTranslator,
  mapApiErrors,
  touchAllFields,
  validateForm,
  type ApiValidationPayload,
  type FieldRule,
  type ValidationErrors,
  type ValidationTranslator,
} from '@/lib/validation';

type UseValidatedFormOptions<T extends string> = {
  initialValues: Record<T, string>;
  rules: FieldRule<T>[];
  translate?: ValidationTranslator;
  translations?: Record<string, unknown>;
  onSubmit: (values: Record<T, string>) => Promise<void>;
};

export function useValidatedForm<T extends string>({
  initialValues,
  rules,
  translate,
  translations,
  onSubmit,
}: UseValidatedFormOptions<T>) {
  const t = translate ?? createValidationTranslator(translations);

  const [values, setValues] = useState<Record<T, string>>(initialValues);
  const [errors, setErrors] = useState<ValidationErrors<T>>({});
  const [touched, setTouched] = useState<Partial<Record<T, boolean>>>({});
  const [formError, setFormError] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [shake, setShake] = useState(false);

  const triggerShake = useCallback(() => {
    setShake(true);
    window.setTimeout(() => setShake(false), 450);
  }, []);

  const setFieldValue = useCallback((field: T, value: string) => {
    setValues(prev => ({ ...prev, [field]: value }));
    setErrors(prev => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setFormError('');
  }, []);

  const touchField = useCallback((field: T) => {
    setTouched(prev => ({ ...prev, [field]: true }));
  }, []);

  const validateClient = useCallback(() => {
    const result = validateForm(values as Record<string, unknown>, rules, t);
    setErrors(result.errors);
    setTouched(touchAllFields(rules));
    return result.valid;
  }, [rules, t, values]);

  const applyApiErrors = useCallback((payload?: ApiValidationPayload | null) => {
    const mapped = mapApiErrors<T>(payload);
    setErrors(mapped.fieldErrors);
    setFormError(mapped.formError);
    setTouched(touchAllFields(rules));
    triggerShake();
  }, [rules, triggerShake]);

  const handleSubmit = useCallback(async (event?: React.FormEvent) => {
    event?.preventDefault();
    setFormError('');

    if (!validateClient()) {
      setStatus('error');
      triggerShake();
      return false;
    }

    setStatus('loading');
    try {
      await onSubmit(values);
      setStatus('success');
      setErrors({});
      setTouched({});
      return true;
    } catch (error: unknown) {
      setStatus('error');
      const payload = (error as { response?: { data?: ApiValidationPayload } })?.response?.data;
      if (payload?.errors) {
        applyApiErrors(payload);
      } else {
        setFormError(payload?.message ?? payload?.error ?? t('failed', 'Please fix the errors below.'));
        triggerShake();
      }
      return false;
    }
  }, [applyApiErrors, onSubmit, t, triggerShake, validateClient, values]);

  const reset = useCallback((nextValues?: Partial<Record<T, string>>) => {
    setValues(prev => ({ ...prev, ...(nextValues ?? {}) }));
    setErrors({});
    setTouched({});
    setFormError('');
    setStatus('idle');
    setShake(false);
  }, []);

  return {
    values,
    errors,
    touched,
    formError,
    status,
    shake,
    setFieldValue,
    touchField,
    handleSubmit,
    applyApiErrors,
    reset,
    setStatus,
    setFormError,
    validateClient,
    triggerShake,
  };
}
