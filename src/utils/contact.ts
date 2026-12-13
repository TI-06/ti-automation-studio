export interface ContactInput {
  name?: string;
  email: string;
  category?: string;
  problem: string;
  request?: string;
  budget?: string;
  timing?: string;
  consent: boolean;
  website?: string;
  toolSource?: string;
}

export type ValidationResult =
  | { ok: true; errors: Record<string, string>; input: ContactInput }
  | { ok: false; errors: Record<string, string> };

const limits: Record<string, number> = {
  name: 100,
  email: 254,
  category: 100,
  problem: 3000,
  request: 3000,
  budget: 100,
  timing: 100,
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateContactInput(raw: unknown): ValidationResult {
  const errors: Record<string, string> = {};
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { ok: false, errors: { form: '送信内容を確認してください。' } };
  }
  const input = raw as Record<string, unknown>;
  const readText = (field: string) => {
    const value = input[field];
    if (value == null) return '';
    if (typeof value !== 'string') {
      errors[field] = '入力形式を確認してください。';
      return '';
    }
    return value.trim();
  };
  const email = readText('email');
  const problem = readText('problem');

  if (!email) errors.email ??= 'メールアドレスを入力してください。';
  else if (email.length > limits.email || !emailPattern.test(email)) errors.email = 'メールアドレスの形式を確認してください。';

  if (!problem) errors.problem ??= '現在困っていることを入力してください。';
  else if (problem.length > limits.problem) errors.problem = `${limits.problem}文字以内で入力してください。`;

  if (input.consent !== true) errors.consent = '個人情報の取扱いへの同意が必要です。';

  // 通常の利用者には見えない項目。自動入力Botが埋めた場合は拒否する。
  if (readText('website')) errors.website = '送信内容を確認してください。';

  const optional = {} as Record<'name' | 'category' | 'request' | 'budget' | 'timing', string>;
  for (const field of ['name', 'category', 'request', 'budget', 'timing'] as const) {
    const value = readText(field);
    optional[field] = value;
    if (value.length > limits[field]) errors[field] = `${limits[field]}文字以内で入力してください。`;
  }

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true, errors,
    input: {
      ...optional, email, problem, consent: true, website: '',
      toolSource: typeof input.toolSource === 'string' ? input.toolSource : undefined,
    },
  };
}

/** JSON応答の形式に依存せず、明示的な成功応答だけを受理する。 */
export function isContactAccepted(value: unknown): value is { ok: true } {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    && (value as Record<string, unknown>).ok === true;
}

export function normalizeContactInput(input: ContactInput): ContactInput {
  return {
    name: input.name?.trim() || undefined,
    email: input.email.trim(),
    category: input.category?.trim() || undefined,
    problem: input.problem.trim(),
    request: input.request?.trim() || undefined,
    budget: input.budget?.trim() || undefined,
    timing: input.timing?.trim() || undefined,
    consent: input.consent,
    website: '',
  };
}
