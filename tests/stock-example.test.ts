import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseCsvBytes } from '../src/lib/tools/data-cleaner/import';
import { findDuplicateGroups, duplicateRowsToDelete } from '../src/lib/tools/data-cleaner/duplicates';

it('公開CSVの倉庫別在庫を実際の重複判定で検算する', () => {
  const data = parseCsvBytes(new Uint8Array(readFileSync('public/samples/stock-by-warehouse.csv')), 'utf-8');
  expect(data.columns.map(c => c.name)).toEqual(['商品コード','倉庫','在庫数']);
  expect(data.rows).toHaveLength(4);
  const check = (count: number) => {
    const groups = findDuplicateGroups(data, data.columns.slice(0,count).map(c => c.id));
    const remove = groups.flatMap(group => duplicateRowsToDelete(group, 'first'));
    const total = data.rows.reduce((sum,row,i) => sum + (remove.includes(i) ? 0 : Number(row[2])), 0);
    return {remove,total};
  };
  expect(check(0)).toEqual({remove:[],total:15});
  expect(check(1)).toEqual({remove:[1,2],total:7});
  expect(check(2)).toEqual({remove:[2],total:10});
});
