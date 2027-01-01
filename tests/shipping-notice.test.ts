import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { shippingNoticeStory as story } from '../src/data/shipping-notice-story';
import { compareWorkbooks } from '../src/lib/tools/excel-diff/compare';
import { parseWorkbook } from '../src/lib/tools/excel-diff/workbook';

it('発送通知の配布Excelで行順の影響、注文の重複、2件の入れ替わりと修正を再現する', () => {
  const sample = story.blocks.find(b => b.type === 'practice');
  const table = story.blocks.find(b => b.type === 'table');
  if (!sample?.second || !table) throw Error('練習用Excelが2冊と比較表が必要です');
  expect(story.relatedToolSlug).toBe('excel-diff');
  const read = (path: string) => Uint8Array.from(readFileSync(new URL('../public' + path, import.meta.url))).buffer;
  const before = parseWorkbook(read(sample.file), sample.file);
  const bytes = read(sample.second.file);
  const after = parseWorkbook(bytes, sample.second.file);
  const rows = after.sheets[0].rows.slice(1);
  expect(rows.map(r => r[1])).toEqual(['S4','S3','S1','S2']);
  expect(before.sheets[0].rows.slice(1).map(([order,id,num]) =>
    [order + '／' + id, num, rows.find(r => r[1] === id)?.[2]])).toEqual(table.rows);
  const options = { sheetName: '発送', mode: 'key-columns' as const, keyColumns: ['出荷ID'] };
  expect(compareWorkbooks(before, after, { ...options, mode: 'row-number', keyColumns: [] }).diffs).toHaveLength(11);
  expect(() => compareWorkbooks(before, after, { ...options, keyColumns: ['注文番号'] })).toThrow('2行目と3行目');
  expect(compareWorkbooks(before, after, options).diffs).toMatchObject([
    { kind:'value', rowKey:'S2', address:'C5', beforeValue:'T20', afterValue:'T30' },
    { kind:'value', rowKey:'S3', address:'C3', beforeValue:'T30', afterValue:'T20' },
  ]);
  const book = XLSX.read(bytes);
  book.Sheets['発送'].C3 = { t:'s', v:'T30' };
  book.Sheets['発送'].C5 = { t:'s', v:'T20' };
  const corrected = parseWorkbook(XLSX.write(book, { type:'array', bookType:'xlsx' }), 'corrected.xlsx');
  expect(compareWorkbooks(before, corrected, options).diffs).toEqual([]);
});
