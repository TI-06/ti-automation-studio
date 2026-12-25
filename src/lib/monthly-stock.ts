function parse(text: string, month: string) {
  const rows = new Map<string, number>();
  let total = 0;
  for (const [i,line] of text.split(/\r?\n/).entries()) {
    if (!line.trim()) continue;
    const parts = line.split(line.includes('\t') ? '\t' : ',').map(x => x.trim());
    const [code, raw] = parts;
    const at = month + 'の' + (i+1) + '行目';
    if (parts.length !== 2 || !code || /["\r]/.test(code) || !/^\d+$/.test(raw))
      throw new Error(at + 'を「商品コード、数量」の2列にしてください。数量は半角の整数で入力します。');
    if (rows.has(code)) throw new Error(at + 'で商品コードが重複しています。倉庫別の数量は商品ごとに合計してください。');
    total += Number(raw);
    if (!Number.isSafeInteger(total)) throw new Error(at + 'で数量の合計が大きくなりすぎました。');
    rows.set(code, Number(raw));
    if (rows.size > 1000) throw new Error('各月1,000行以内で比較してください。');
  }
  if (!rows.size) throw new Error(month + 'のデータを入力してください。');
  return {rows,total};
}

export function compareStock(before: string, after: string) {
  const a = parse(before,'先月'), b = parse(after,'今月');
  const codes = new Set([...a.rows.keys(), ...b.rows.keys()]);
  const rows = Array.from(codes, code => {
    const prev = a.rows.get(code), now = b.rows.get(code);
    const diff = (now ?? 0) - (prev ?? 0);
    const status = now === undefined ? '今月の行なし' : prev === undefined ? '先月の行なし' : diff ? '数量変更' : '同じ';
    return {code,prev,now,diff,status};
  });
  return {prev:a.total,now:b.total,rows};
}
