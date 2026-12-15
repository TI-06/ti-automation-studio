import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { checkedSheetArea, checkedRowWidth, checkedWorkbookArea, MAX_RANGE_CELLS } from '../src/lib/tools/sheet-range';
import { parseWorkbook } from '../src/lib/tools/excel-diff/workbook';
import { parseExcelBuffer, parseCsvBytes } from '../src/lib/tools/data-cleaner/import';
import { parseDashboardExcel, parseDashboardCsv } from '../src/lib/tools/dashboard-builder/import';

function book(refs: string[]): ArrayBuffer {
  const wb = XLSX.utils.book_new();
  refs.forEach((ref,i)=>{
    const sheet = XLSX.utils.aoa_to_sheet([['コード','金額'],['A001',100]]);
    sheet['!ref'] = ref;
    XLSX.utils.book_append_sheet(wb,sheet,'Sheet'+(i+1));
  });
  return XLSX.write(wb,{type:'array',bookType:'xlsx'}) as ArrayBuffer;
}
describe('大きなセル範囲の事前検査',()=>{
  it('上限内・境界・空シートを正しく扱う',()=>{
    expect(checkedSheetArea({})).toBe(0);
    expect(checkedSheetArea({'!ref':'A1:T100000'})).toBe(MAX_RANGE_CELLS);
    expect(checkedSheetArea({'!ref':'B2:C4'})).toBe(6);
    expect(checkedSheetArea({'!ref':'B2:C4'},true)).toBe(12);
  });
  it('行数だけでは判定できない横長・飛び地の範囲を拒否する',()=>{
    expect(()=>checkedSheetArea({'!ref':'A1:XFD100000'})).toThrow('200万セル');
    expect(()=>checkedSheetArea({'!ref':'XFD100000:XFD100000'},true)).toThrow('200万セル');
  });
  it('複数シートの合計を配列生成前に検査する',()=>{
    expect(()=>checkedWorkbookArea([{'!ref':'A1:T60000'},{'!ref':'A1:T60000'}])).toThrow('ブック全体');
    expect(()=>parseWorkbook(book(['A1:T60000','A1:T60000']),'large.xlsx')).toThrow('ブック全体');
  });
  it('3ツールとも過大なExcel範囲を展開前に拒否する',()=>{
    // Keep the generated test workbook just above the bound; the extreme range is tested without writing a file.
    const bytes=book(['A1:U100000']);
    expect(()=>parseWorkbook(bytes,'large.xlsx')).toThrow('200万セル');
    expect(()=>parseExcelBuffer(bytes,'large.xlsx')).toThrow('200万セル');
    expect(()=>parseDashboardExcel(bytes,'large.xlsx')).toThrow('200万セル');
  });
  it('通常ファイルの既存データと行列数を維持する',()=>{
    const bytes=book(['A1:B2']);
    expect(parseWorkbook(bytes,'normal.xlsx').sheets[0].rows).toEqual([['コード','金額'],['A001',100]]);
    expect(parseExcelBuffer(bytes,'normal.xlsx').dataset.rows).toEqual([['A001',100]]);
    expect(parseDashboardExcel(bytes,'normal.xlsx').dataset.rows).toEqual([['A001',100]]);
    const csv=new TextEncoder().encode('コード,金額\nA001,100\n');
    expect(parseCsvBytes(csv,'utf-8').rows).toEqual([['A001','100']]);
    expect(parseDashboardCsv(csv,'utf-8').rows[0][0]).toBe('A001');
  });
  it('100,000行の幅取得に引数展開を使わず、過大な長方形を拒否する',()=>{
    const rows=Array.from({length:100000},()=>['A']);
    expect(checkedRowWidth(rows)).toBe(1);
    rows[0]=Array(21).fill('A');
    expect(()=>checkedRowWidth(rows)).toThrow('200万セル');
  });
});
