import { checkedRowWidth } from './sheet-range';
function fail(message: string): never {
  throw Error(message);
}
export function parseCsv(text: string, sep: string, limit = 50000) {
  if (!text.trim() || text.includes('\0')) fail('空のファイルまたは非対応形式です');
  const rows: string[][] = [];
  let row: string[] = [],
    v = '',
    quoted = false,
    closed = false;
  const push = () => {
    row.push(v);
    v = '';
    closed = false;
    if (row.length > 256) fail('256列までです');
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') v += c;
      else if (text[i + 1] === '"') {
        v += c;
        i++;
      } else {
        quoted = false;
        closed = true;
      }
    } else if (c === sep) push();
    else if (c === '\r' || c === '\n') {
      push();
      rows.push(row);
      row = [];
      if (c === '\r' && text[i + 1] === '\n') i++;
    } else if (closed) fail(rows.length + 1 + '行目の引用符の後に不正な文字があります');
    else if (c === '"') {
      if (v) fail(rows.length + 1 + '行目の引用符の位置を確認してください');
      quoted = true;
    } else v += c;
    if (rows.length > limit) fail('見出しを含め' + limit.toLocaleString('ja-JP') + '行までです');
  }
  if (quoted) fail(rows.length + 1 + '行目の閉じていない引用符があります');
  if (row.length || v || closed) {
    push();
    rows.push(row);
  }
  if (rows.length > limit) fail('見出しを含め' + limit.toLocaleString('ja-JP') + '行までです');
  checkedRowWidth(rows);
  return rows;
}
