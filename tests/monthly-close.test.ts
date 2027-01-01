import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { parseDashboardExcel } from '../src/lib/tools/dashboard-builder/import';
import { inferDashboardColumns } from '../src/lib/tools/dashboard-builder/inference';
import { applyDashboardFilters } from '../src/lib/tools/dashboard-builder/filters';

const article = readFileSync(new URL('../src/components/MonthlyCloseExample.astro', import.meta.url),'utf8');
const bytes = readFileSync(new URL('../public/samples/monthly-close.xlsx', import.meta.url));
const book = XLSX.read(bytes);
it('記事の式と配布物が一致し、20日の夕方と21日の午前0時を別の期間に含める', () => {
  expect(book.SheetNames).toEqual(['明細','集計']);
  expect(article).toContain('/samples/monthly-close.xlsx');
  const sheet = book.Sheets['集計'];
  for (const col of ['B2','C2','D2']) expect(article).toContain('=' + sheet[col].f);
  const rows = XLSX.utils.sheet_to_json<number[]>(book.Sheets['明細'], {header:1}).slice(1);
  expect(rows).toHaveLength(6);
  for (const n of [2,3,4]) {
    const start = sheet['A'+n].v, end = sheet['B'+n].v;
    const inRange = rows.filter(([time]) => time >= start && time < end);
    const total = (items: number[][]) => items.reduce((sum,row) => sum + row[1],0);
    const expected = [total(inRange), inRange.length, total(inRange.filter(([time]) => time <= end-1))];
    expect(expected).toEqual([[5000,3,3500],[0,2,4000],[0,0,0]][n-2]);
    expect(['C','D','E'].map(c => sheet[c+n].v)).toEqual(expected);
  }
});
it('無料ダッシュボードの日付フィルタは終了日を含み、集計シートと同じ件数と金額になる', () => {
  const {dataset} = parseDashboardExcel(bytes, 'monthly-close.xlsx');
  const cols = inferDashboardColumns(dataset);
  expect(cols[0].role).toBe('date');
  function summary(start:string,end:string) {
    const rows = applyDashboardFilters(dataset,cols,[{id:'range',columnId:cols[0].id,type:'date-range',start,end}]);
    return [rows.length,rows.reduce((sum,row)=>sum+Number(row[1]),0)];
  }
  expect(summary('2026-12-21','2027-01-20')).toEqual([3,5000]);
  expect(summary('2026-12-21','2027-01-21')).toEqual([4,9000]);
  expect(summary('2027-01-21','2027-02-20')).toEqual([2,0]);
  expect(summary('2027-01-01','2027-01-31')).toEqual([3,7800]);
});
