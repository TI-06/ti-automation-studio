import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { parseExcelBuffer } from '../src/lib/tools/data-cleaner/import';
import { findDuplicateGroups, duplicateRowsToDelete } from '../src/lib/tools/data-cleaner/duplicates';

const article = readFileSync(new URL('../src/components/TransferExample.astro', import.meta.url), 'utf8');
const bytes = readFileSync(new URL('../public/samples/transfer-check.xlsx', import.meta.url));

it('受注の伝票番号だけで3・4行目が重複し、金額まで含めると重複しない', () => {
  const { dataset, sheetNames } = parseExcelBuffer(bytes, 'transfer-check.xlsx');
  expect(sheetNames).toEqual(['受注', '台帳']);
  expect(dataset.columns.map(c => c.name)).toEqual(['伝票番号', '金額']);
  const groups = findDuplicateGroups(dataset, [dataset.columns[0].id]);
  expect(groups).toMatchObject([{ keyValues:['T102'], rowIndexes:[1,2] }]);
  expect(duplicateRowsToDelete(groups[0], 'first')).toEqual([2]);
  expect(findDuplicateGroups(dataset, dataset.columns.map(c => c.id))).toEqual([]);
});

it('練習用の式と掲載式が一致し、修正前後の件数に0円を含める', () => {
  const book = XLSX.read(bytes);
  const ledger = book.Sheets['台帳'];
  const orders = XLSX.utils.sheet_to_json<[string, number]>(book.Sheets['受注'], {header:1}).slice(1);
  expect(article).toContain('/samples/transfer-check.xlsx');
  for (const cell of ['B2','C2','B7','B8']) expect(article).toContain('=' + ledger[cell].f);
  function results() {
    return [2,3,4,5].map(i => {
      const rows = orders.filter(([id]) => id === ledger['A'+i].v);
      return rows.length === 1 ? rows[0][1] : rows.length ? '重複' : '未登録';
    });
  }
  expect(results()).toEqual([1200,'重複',0,'未登録']);
  expect([2,3,4,5].map(i => ledger['C'+i].v)).toEqual(results());
  expect([ledger.B7.v,ledger.B8.v]).toEqual([2,1200]);
  orders[2][0] = 'T104';
  expect(results()).toEqual([1200,4800,0,5800]);
  expect(orders.reduce((sum,[,amount]) => sum + amount,0)).toBe(11800);
});
