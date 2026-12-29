import { isTool } from './journey';

export const questions = [
  { label: '作業', title: '何を頼みたいですか？', choices: [
    '今あるExcelマクロやGASを直す', '転記・集計・PDF作成などを自動化する',
    '入力画面や管理台帳を新しく作る', 'どこから手を付けるか相談したい',
  ] },
  { label: '範囲', title: 'どこまで対応が必要ですか？', choices: [
    'エラー1つ、または決まった作業1つ', '入力から集計・帳票まで複数の作業',
    '外部サービスやデータベースとの連携', 'まだ決まっていない',
  ] },
  { label: '利用方法', title: '誰がどのように使いますか？', choices: [
    '一人で使う', '同じファイルを複数人で順番に使う',
    '同時に入力する、または権限を分ける', 'まだ決まっていない',
  ] },
] as const;

export type Answers = [number, number, number];
export function complete(values: unknown): values is Answers {
  return Array.isArray(values) && values.length === questions.length &&
    questions.every((q,i) => Number.isInteger(values[i]) && values[i] >= 0 && values[i] < q.choices.length);
}

export function estimateBand(answers: Answers) {
  const [task, scope, usage] = answers;
  if (scope === 2 || usage === 2) return 'custom';
  if (answers.includes(3)) return 'unknown';
  if (task === 2 || scope === 1) return 'workflow';
  return task === 0 ? 'repair' : 'single';
}

export function estimateMemo(answers: Answers) {
  return ['次の内容で開発費用を相談したいです。',
    ...questions.map((q,i) => '・' + q.label + '　' + q.choices[answers[i]]),
  ].join('\n');
}

export function estimateSource(source: string | null) {
  return source && isTool(source) && source !== 'monthly-stock' && source !== 'schedule-demo'
    ? source : 'price-check';
}

// Only the three option indices pass between these pages. No budget, files or free text.
const key = 'ti_estimate_once';
export function passEstimate(source: string, answers: Answers): boolean {
  try {
    sessionStorage.setItem(key, JSON.stringify({ source, answers, at: Date.now() }));
    return true;
  } catch { return false; }
}

export function takeEstimate(source: string | null): Answers | null {
  try {
    const raw = sessionStorage.getItem(key);
    sessionStorage.removeItem(key);
    if (!raw || !source || source !== estimateSource(source)) return null;
    const data = JSON.parse(raw);
    const age = Date.now() - data.at;
    return data.source === source && complete(data.answers) && Number.isFinite(data.at) &&
      age >= 0 && age < 10 * 60 * 1000 ? data.answers : null;
  } catch { return null; }
}
