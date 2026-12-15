import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { hasCsvFormulaRisk, CsvFormulaRiskError } from '../src/lib/tools/csv-safety';
import { exportCleanerCsv, exportCleanerWorkbook } from '../src/lib/tools/data-cleaner/export';
import { exportDiffCsv } from '../src/lib/tools/excel-diff/export';
import type { CleanerDataset } from '../src/lib/tools/data-cleaner/types';
import type { DiffEntry } from '../src/lib/tools/excel-diff/types';
describe('CSV保存時の数式風文字列の確認', () => {
  it.each(['=1+2',' +1','-123','@a','＝1','\tA','\rA','\nA','\u200b=1'])('要確認の文字列: %j', value => expect(hasCsvFormulaRisk(value)).toBe(true));
  it.each([null,123,-123,true,'00123','商品A','A=1'])('通常の値: %j', value => expect(hasCsvFormulaRisk(value)).toBe(false));
  const dataset: CleanerDataset = { sheetName:'一覧', columns:[{id:'c',name:'コード',index:0}], rows:[['=1+2'],['00123']] };
  it('両文字コードで確認なしの出力を拒否し、明示した元データ出力は値を変更しない', async () => {
    for(const encoding of ['utf-8','shift_jis'] as const) {
      expect(() => exportCleanerCsv(dataset,encoding)).toThrow(CsvFormulaRiskError);
      const blob=exportCleanerCsv(dataset,encoding,true);
      expect(new TextDecoder(encoding).decode(await blob.arrayBuffer())).toContain('=1+2\r\n00123');
    }
    expect(() => exportCleanerCsv({...dataset,columns:[{id:'c',name:'=1+2',index:0}],rows:[]},'utf-8')).toThrow(CsvFormulaRiskError);
  });
  it('Excel保存は数式風文字列を文字列セルとして保持する', async () => {
    const wb=XLSX.read(await exportCleanerWorkbook(dataset,[],false).arrayBuffer(),{type:'array'});
    expect(wb.Sheets['一覧'].A2.t).toBe('s');
    expect(wb.Sheets['一覧'].A2.v).toBe('=1+2');
    expect(wb.Sheets['一覧'].A2.f).toBeUndefined();
  });
  it('差分CSVでも危険な値を検出し、明示した出力では元の値を保持する', async () => {
    const diffs: DiffEntry[]=[{id:'1',kind:'value',sheetName:'一覧',beforeValue:'=1+2',afterValue:123}];
    expect(() => exportDiffCsv(diffs)).toThrow(CsvFormulaRiskError);
    expect(await exportDiffCsv(diffs,true).text()).toContain('"=1+2"');
  });
});

it('両ツールで専用ダイアログを使用し、明示選択なしに元データを保存しない', () => {
  const dialog=readFileSync(new URL('../src/components/tools/CsvExportDialog.astro',import.meta.url),'utf8');
  const helper=readFileSync(new URL('../src/scripts/tools/csv-export-confirm.ts',import.meta.url),'utf8');
  expect(dialog).toContain('value="cancel" autofocus');
  expect(dialog).toContain('value="raw"');
  expect(helper).toContain("dialog.returnValue = 'cancel'");
  expect(helper).toContain("dialog.returnValue === 'raw'");
  for(const slug of ['excel-diff','data-cleaner']){
    expect(readFileSync(new URL('../src/pages/tools/'+slug+'.astro',import.meta.url),'utf8')).toContain('<CsvExportDialog />');
    const source=readFileSync(new URL('../src/scripts/tools/'+slug+'.ts',import.meta.url),'utf8');
    expect(source).toContain('if (!await confirmRawCsv()) return;');
    expect(source).not.toContain('window.confirm');
  }
});
