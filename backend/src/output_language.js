// Output copy only. Enum values, IDs, scripture quotes and user text are immutable.
export function outputLanguageInstructions(locale) {
  return locale === 'en-US' ? '\nOUTPUT LANGUAGE: Write user-facing prose, questions and answer examples in clear, gentle English. This replaces only Korean-output wording in the base policy. Preserve all safety and religious-integrity rules. Keep schema keys, canonical emotion enum values, IDs, supplied scripture quotes and verbatim user quotes unchanged. Never translate or invent scripture.\n' : '';
}
