import { describe, expect, it } from 'vitest';
import * as X from 'xlsx';
import { sample, compare, selectLines, readFreight, output, excel, csvText } from '../src/lib/tools/freight';
import { parseCsv } from '../src/lib/tools/parse-csv';
const read = (s: string) => readFreight(new TextEncoder().encode(s), 'utf-8');
const rows = (s: string) => selectLines(read('番号,金額\n' + s), 0, 1);
const audit = (a: string, b: string) => compare(rows(a), rows(b), true);

describe('運賃の支払前確認', () => {
  it('架空の台帳と手計算した明細・元行・合計が一致する', () => {
    const a = selectLines(read(sample[0]), 0, 1),
      b = selectLines(read(sample[1]), 0, 1);
    for (const bills of [b, [...b].reverse()]) {
      const r = compare(a, bills, true);
      expect(r.net).toBe(120);
      expect(r.totals).toEqual({
        keys: 5,
        errors: 0,
        count: 2,
        planned: 1450,
        billed: 1570,
        plus: 120,
        minus: 0,
        over: 1,
        under: 0,
      });
      expect(r.results.map((x) => [x.id, x.status, x.diff])).toEqual([
        ['0001', '予定超過', 120],
        ['0002', '一致', 0],
        ['0003', '出荷のみ', null],
        ['0005', '複数行保留', null],
        ['0004', '請求のみ', null],
      ]);
      const values = output(r.results.filter((x) => x.diff !== 0));
      expect(values[1]).toEqual([
        '0001',
        '予定超過',
        2,
        '0001',
        800,
        '',
        3,
        '0001',
        920,
        '',
        120,
        '追加料金や適用サイズを確認してください。',
      ]);
      expect(
        values
          .slice(3, 6)
          .map((v) => v[2] || v[6])
          .sort(),
      ).toEqual([5, 5, 6]);
    }
  });
  it('条件未確認・列重複・不正列を拒否', () => {
    expect(() => compare(rows('0,2'), rows('0,2'), false)).toThrow(/契約/);
    for (const i of [0, -1, 3]) expect(() => selectLines(read(sample[0]), 0, i)).toThrow(/別の列/);
  });
  it('正負を相殺しても2件。桁補完や整数の丸めなし', () => {
    const r = audit(' ００-０１ ,800\n1,600\n02,0', '0001,700\n1,700\n02,0');
    expect(r.net).toBe(0);
    expect(r.totals).toMatchObject({ count: 3, over: 1, under: 1, plus: 100, minus: -100 });
    expect(r.results.map((x) => x.diff)).toEqual([-100, 100, 0]);
  });
  it('両側重複・別料金・訂正は合計しない', () => {
    const a = selectLines(read('id,cost,印\n1-2,2,\n12,3,\n13,44,訂正\n14,1,0'), 0, 1, 2);
    const r = compare(a, rows('12,1\n12,4\n13,44\n14,0'), true);
    expect(r.net).toBeNull();
    expect(r.results.map((x) => x.status)).toEqual(['複数行保留', '保留印あり', '保留印あり']);
    expect(
      output(r.results)
        .slice(1, 5)
        .every((row) => row[10] === ''),
    ).toBe(true);
  });
  it('番号不明を連結せず片側を暫定にする', () => {
    const r = audit(',0\n1e4,1\n3,400\n1--2,1', ',1\n21,70');
    expect(r.totals).toMatchObject({ keys: 2, errors: 4, count: 0 });
    expect(r.results.filter((x) => x.status.includes('暫定'))).toHaveLength(2);
  });
  it.each(['', ' ', '-1', '+1', '1.0', '1e5', '"12,34"', '1000000000', '12/31'])(
    '不正金額 %s を保留',
    (v) => {
      expect(audit('1,' + v, '1,0').results[0].status).toBe('金額保留');
    },
  );
  it('CP932・BOM・引用符・改行を含んでもレコード番号を維持し未選択列を捨てる', () => {
    const cp = readFreight(
      Uint8Array.from([148, 212, 141, 134, 44, 137, 126, 10, 48, 49, 44, 49]),
      'shift_jis',
    );
    expect(cp).toEqual([
      ['番号', '円'],
      ['01', '1'],
    ]);
    const a = selectLines(read('\ufeff補足,額,番号\r\n"秘密\n""メモ""","1,200",01\r\nx,200,02'), 2, 1);
    const r = compare(a, rows('01,1200\n02,200'), true);
    expect(r.net).toBe(0);
    expect(output(r.results)[2][2]).toBe(3);
    expect(csvText(r.results)).not.toContain('秘密');
  });
  it('形式異常・過大ファイルは途中結果を出さない', () => {
    for (const text of ['', 'id,円', 'a,b\n"1,1', 'a,b\n1', 'a,b\n1,1,1', 'a,b\n1,\0'])
      expect(() => read(text)).toThrow();
    expect(() => readFreight(new Uint8Array([255]), 'utf-8')).toThrow(/文字コード/);
    expect(() => readFreight(new Uint8Array(5000001), 'utf-8')).toThrow(/5MB/);
    expect(() => rows('1'.repeat(129) + ',0')).toThrow(/128/);
    expect(() => rows('1,1\n'.repeat(10001))).toThrow(/10,001/);
  });
  it('各1万件の最大額を正確に照合', () => {
    const lines = Array.from({ length: 10000 }, (_, i) => i + ',999999999').join('\n');
    const r = audit(lines, lines);
    expect(r.totals.billed).toBe(9999999990000);
    expect(r.net).toBe(0);
  });
  it('保存後の再読込で式を実行せず、先頭ゼロは文字列、差額は数値', async () => {
    const r = audit('00001,50\n=1+2,0\n @x,1\n1,＋1', '00001,20');
    const csv = parseCsv(csvText(r.results).slice(1), ',');
    expect(csv[2][3]).toBe("'=1+2");
    expect(csv[3][3]).toBe("' @x");
    expect(csv[4][4]).toBe("'＋1");
    const ws = X.read(await excel(r.results), { type: 'array' }).Sheets['運賃照合'];
    expect(ws.A2).toMatchObject({ t: 's', v: '00001' });
    expect(ws.K2).toMatchObject({ t: 'n', v: -30 });
    expect(ws.D3).toMatchObject({ t: 's', v: '=1+2' });
    expect(Object.values(ws).some((c) => c.f)).toBe(false);
  });
});
