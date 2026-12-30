import { parseCsv } from './parse-csv';
import { hasCsvFormulaRisk } from './csv-safety';

export const limit = 5_000_000;
export const sample = [
  '送り状番号,予定運賃\n0001,800\n0002,650\n0003,700\n0005,900',
  '送り状番号,請求運賃\n0002,650\n0001,920\n0004,580\n0005,900\n0005,100',
];

export function readFreight(bytes: Uint8Array, encoding: string) {
  if (bytes.length > limit) throw Error('5MBを超えています。対象期間を絞ってください。');
  let text: string;
  try {
    text = new TextDecoder(encoding, { fatal: true }).decode(bytes);
  } catch {
    throw Error('文字コードを変更して読み直してください。');
  }
  if (text.includes('\ufffd')) throw Error('文字化けがあります。元のCSVと文字コードをご確認ください。');
  const rows = parseCsv(text, ',', 10001);
  if (rows.length < 2 || rows[0].length < 2 || !rows[0].some((v) => v.trim()))
    throw Error('見出しと2列以上の明細が必要です。カンマ区切りのCSVを選んでください。');
  rows.forEach((r, i) => {
    if (r.length !== rows[0].length)
      throw Error(i + 1 + '行目の列数を見出しに合わせてください。桁区切りを含む値は二重引用符で囲みます。');
  });
  return rows;
}

export interface Line {
  row: number;
  raw: string;
  cost: string;
  flag: string;
}
export function selectLines(table: string[][], id: number, amount: number, flag = -1): Line[] {
  const cols = flag === -1 ? [id, amount] : [id, amount, flag];
  if (
    new Set(cols).size !== cols.length ||
    cols.some((c) => !Number.isInteger(c) || c < 0 || c >= table[0].length)
  )
    throw Error('番号・運賃・保留印にはそれぞれ別の列を選択してください。');
  return table.slice(1).map((r, i) => {
    if (cols.some((c) => r[c].length > 128)) throw Error(i + 2 + '行目の選択列を128文字以内にしてください。');
    return { row: i + 2, raw: r[id], cost: r[amount], flag: r[flag] ?? '' };
  });
}

function key(raw: string) {
  const number = raw.trim().replace(/[０-９]/g, (d) => String(d.charCodeAt(0) - 65296));
  return /^\d+(-\d+)*$/.test(number) ? number.replaceAll('-', '') : '';
}
// At most 10,000 comparable amounts per file. Even their sum is an exact integer.
function yen(raw: string) {
  const s = raw.trim();
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(s)) return null;
  const n = Number(s.replaceAll(',', ''));
  return n <= 999_999_999 ? n : null;
}
type Group = { id: string; left: Line[]; right: Line[] };
export type Finding = Group & { status: string; reason: string; diff: number | null };

export function compare(plans: Line[], bills: Line[], confirmed: boolean) {
  if (!confirmed) throw Error('契約・締め期間・税区分・費目の一致を確認してください。');
  const groups = new Map<string, Group>();
  let errors = 0;
  for (const [side, lines] of [
    ['left', plans],
    ['right', bills],
  ] as const) {
    for (const line of lines) {
      const id = key(line.raw);
      const k = id || 'error' + ++errors;
      const group: Group = groups.get(k) ?? { id, left: [], right: [] };
      group[side].push(line);
      groups.set(k, group);
    }
  }
  const totals = {
    keys: groups.size - errors,
    errors,
    count: 0,
    planned: 0,
    billed: 0,
    plus: 0,
    minus: 0,
    over: 0,
    under: 0,
  };
  const results = Array.from(groups.values(), (group): Finding => {
    const { id, left, right } = group;
    const pending = (status: string, reason: string) => ({ ...group, status, reason, diff: null });
    if (!id) return pending('番号エラー', '元の番号を確認し、指数表記や空欄を数字に直してください。');
    if (left.length > 1 || right.length > 1)
      return pending('複数行保留', '重複・親子伝票・追加料金を確認し、1件ずつに整理してください。');
    if ([...left, ...right].some((l) => l.flag.trim()))
      return pending('保留印あり', '訂正・返品・別料金などの内訳を確認してください。');
    const a = yen(left[0]?.cost ?? ''),
      b = yen(right[0]?.cost ?? '');
    const invalid = [left.length && a === null && '出荷', right.length && b === null && '請求'].filter(
      Boolean,
    );
    if (invalid.length)
      return pending('金額保留', invalid.join('・') + 'の運賃を0〜999,999,999の整数円に直してください。');
    const suffix = errors ? '（番号エラー解消まで暫定）' : '';
    if (b === null) return pending('出荷のみ' + suffix, '翌締めの請求に含まれていないか確認してください。');
    if (a === null) return pending('請求のみ' + suffix, '出荷台帳の期間と送り状番号を確認してください。');
    const diff = b - a;
    totals.count++;
    totals.planned += a;
    totals.billed += b;
    if (diff > 0) {
      totals.over++;
      totals.plus += diff;
    }
    if (diff < 0) {
      totals.under++;
      totals.minus += diff;
    }
    return {
      ...group,
      diff,
      status: diff > 0 ? '予定超過' : diff < 0 ? '予定未満' : '一致',
      reason:
        diff > 0
          ? '追加料金や適用サイズを確認してください。'
          : diff < 0
            ? '割引や予定単価を確認してください。'
            : '予定と請求が同額です。',
    };
  });
  return { results, totals, net: totals.count ? totals.billed - totals.planned : null };
}

export function output(results: Finding[]) {
  const fields = (l?: Line) => [
    l?.row ?? '',
    l?.raw ?? '',
    l ? (yen(l.cost) ?? l.cost) : '',
    l?.flag.trim() ? 'あり' : '',
  ];
  const header = [
    '照合番号',
    '判定',
    '出荷行',
    '元の出荷番号',
    '予定円',
    '出荷保留印',
    '請求行',
    '元の請求番号',
    '請求円',
    '請求保留印',
    '差額円',
    '確認事項',
  ];
  // Never pair unrelated detail lines of a duplicate key.
  return [
    header,
    ...results.flatMap((r) => {
      const row = (a?: Line, b?: Line) => [
        r.id,
        r.status,
        ...fields(a),
        ...fields(b),
        r.diff ?? '',
        r.reason,
      ];
      if (r.left.length > 1 || r.right.length > 1)
        return [...r.left.map((a) => row(a)), ...r.right.map((b) => row(undefined, b))];
      return [row(r.left[0], r.right[0])];
    }),
  ];
}
export function csvText(results: Finding[]) {
  return (
    '\ufeff' +
    output(results)
      .map((r) =>
        r
          .map((v) => {
            const value = (hasCsvFormulaRisk(v) ? "'" : '') + String(v);
            return '"' + value.replaceAll('"', '""') + '"';
          })
          .join(','),
      )
      .join('\r\n')
  );
}
export async function excel(results: Finding[]) {
  const X = await import('xlsx');
  const book = X.utils.book_new();
  const sheet = X.utils.aoa_to_sheet(output(results));
  sheet['!cols'] = [24, 28, 9, 24, 14, 12, 9, 24, 14, 12, 14, 68].map((wch) => ({ wch }));
  sheet['!autofilter'] = { ref: sheet['!ref']! };
  X.utils.book_append_sheet(book, sheet, '運賃照合');
  return X.write(book, { bookType: 'xlsx', type: 'array', compression: true }) as ArrayBuffer;
}
