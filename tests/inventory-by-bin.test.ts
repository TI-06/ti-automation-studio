import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { inventoryByBinStory as story } from '../src/data/inventory-by-bin-story';
import { compareWorkbooks } from '../src/lib/tools/excel-diff/compare';
import { parseWorkbook } from '../src/lib/tools/excel-diff/workbook';

const sample = story.blocks.find(b => b.type === 'practice');
if (!sample?.second) throw Error('帳簿と実棚の2冊が必要です');
const read = (path: string) => Uint8Array.from(readFileSync(new URL('../public' + path, import.meta.url))).buffer;
const book = parseWorkbook(read(sample.file), sample.file);
const bytes = read(sample.second.file);
const count = parseWorkbook(bytes, sample.second.file);
const options = {sheetName: '棚卸', mode: 'key-columns' as const, keyColumns: ['商品コード', '棚番']};

it('商品別合計が同じでも、商品と棚の組で比較すると過不足が残る', () => {
  expect(story.relatedToolSlug).toBe('excel-diff');
  for (const key of options.keyColumns) {
    expect(() => compareWorkbooks(book, count, {...options, keyColumns:[key]})).toThrow('重複');
  }
  const result = compareWorkbooks(book, count, options);
  expect(result.summary).toEqual({changed:4, added:0, removed:1, formulaChanged:0, structuralChanged:0});
  expect(result.diffs).toMatchObject([
    {rowKey:'001 / A01', beforeValue:10, afterValue:7},
    {rowKey:'001 / B01', beforeValue:5, afterValue:8},
    {rowKey:'002 / A01', beforeValue:4, afterValue:0},
    {rowKey:'003 / C01', beforeValue:2, afterValue:null, address:'C5'},
    {rowKey:'004 / D01', kind:'row-removed'},
  ]);
  expect(book.sheets[0].rows[5]).toEqual(['004','D01',6]);
  expect(compareWorkbooks(count, book, options).summary).toMatchObject({added:1, removed:0});
});

it('実棚の空欄を0に変えると件数は変わらず、比較後の値だけが変わる', () => {
  const copy = XLSX.read(bytes);
  copy.Sheets['棚卸'].C5 = {t:'n', v:0};
  const filled = parseWorkbook(XLSX.write(copy, {type:'array', bookType:'xlsx'}), 'filled.xlsx');
  const result = compareWorkbooks(book, filled, options);
  expect(result.summary.changed).toBe(4);
  expect(result.diffs.find(d => d.rowKey === '003 / C01')).toMatchObject({beforeValue:2, afterValue:0});
});
