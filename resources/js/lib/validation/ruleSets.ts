import type { ChatMessageField, ChatStartField, CommentFormField, FieldRule } from './types';

export function commentFormRules(isGuest: boolean): FieldRule<CommentFormField>[] {
  const rules: FieldRule<CommentFormField>[] = [];

  if (isGuest) {
    rules.push(
      {
        field: 'author_name',
        labelKey: 'author_name',
        rules: ['required', { type: 'max', value: 100 }],
      },
      {
        field: 'author_email',
        labelKey: 'author_email',
        rules: ['required', 'email', { type: 'max', value: 200 }],
      },
    );
  }

  rules.push(
    {
      field: 'author_website',
      labelKey: 'author_website',
      optional: true,
      rules: ['url', { type: 'max', value: 300 }],
    },
    {
      field: 'body',
      labelKey: 'body',
      rules: ['required', { type: 'min', value: 2 }, { type: 'max', value: 2000 }],
    },
  );

  return rules;
}

export function chatStartRules(): FieldRule<ChatStartField>[] {
  return [
    {
      field: 'name',
      labelKey: 'name',
      rules: ['required', { type: 'max', value: 255 }],
    },
    {
      field: 'email',
      labelKey: 'email',
      rules: ['required', 'email', { type: 'max', value: 255 }],
    },
  ];
}

export function chatMessageRules(): FieldRule<ChatMessageField>[] {
  return [
    ...chatStartRules(),
    {
      field: 'message',
      labelKey: 'message',
      rules: ['required', { type: 'min', value: 1 }, { type: 'max', value: 5000 }],
    },
  ];
}
