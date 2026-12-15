import * as XLSX from 'xlsx';

// Bound rectangular allocations and scans, including empty cells within the used range.
// This is an application limit, not a guarantee of browser memory availability.
export const MAX_RANGE_CELLS = 2_000_000;
export const RANGE_LIMIT_MESSAGE = 'セル範囲が200万セルを超えています。不要な行・列を削除するか、ファイルを分割してお試しください。';

export function checkedSheetArea(sheet: XLSX.WorkSheet, fromOrigin = false): number {
  const ref = sheet['!ref'];
  if (!ref) return 0;
  const { s, e } = XLSX.utils.decode_range(ref);
  if (![s.r,s.c,e.r,e.c].every(n=>Number.isSafeInteger(n)&&n>=0) || e.r<s.r || e.c<s.c) {
    throw new Error('シートのセル範囲を読み取れませんでした。');
  }
  const rows = e.r - (fromOrigin ? 0 : s.r) + 1;
  const columns = e.c - (fromOrigin ? 0 : s.c) + 1;
  const area = rows * columns;
  if (area > MAX_RANGE_CELLS) throw new Error(RANGE_LIMIT_MESSAGE);
  return area;
}

export function checkedRowWidth(rows: unknown[][]): number {
  let width = 0;
  for (const row of rows) width = Math.max(width, row.length);
  if (rows.length * width > MAX_RANGE_CELLS) throw new Error(RANGE_LIMIT_MESSAGE);
  return width;
}

export function checkedWorkbookArea(sheets: XLSX.WorkSheet[]): void {
  let total = 0;
  for (const sheet of sheets) {
    total += checkedSheetArea(sheet, true);
    if (total > MAX_RANGE_CELLS) {
      throw new Error('ブック全体のセル範囲が200万セルを超えています。シートを分けたコピーでお試しください。');
    }
  }
}
