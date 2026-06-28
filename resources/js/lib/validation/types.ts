export type ValidationRule =
  | 'required'
  | 'email'
  | 'url'
  | { type: 'min'; value: number }
  | { type: 'max'; value: number };

export type CommentFormField = 'author_name' | 'author_email' | 'author_website' | 'body';
export type ChatStartField = 'name' | 'email';
export type ChatMessageField = ChatStartField | 'message';

export type FieldRule<T extends string = string> = {
  field: T;
  labelKey?: string;
  optional?: boolean;
  when?: (values: Record<string, unknown>) => boolean;
  rules: ValidationRule[];
};

export type ValidationErrors<T extends string = string> = Partial<Record<T, string>>;

export type ValidateFormResult<T extends string = string> = {
  valid: boolean;
  errors: ValidationErrors<T>;
};

export type ValidationTranslator = (
  key: string,
  fallback: string,
  params?: Record<string, string | number>,
) => string;

export type ApiValidationPayload = {
  success?: boolean;
  message?: string;
  error?: string;
  errors?: Record<string, string | string[]>;
};
