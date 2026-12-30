import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  complete, estimateBand, estimateMemo, estimateSource, passEstimate, questions, takeEstimate, type Answers,
} from '../src/lib/estimate';
import { contactSource } from '../src/data/tool-conversion';

describe('開発料金の目安', () => {
  it('3問64通り。連携や権限があれば個別見積、未定なら金額を断定しない', () => {
    const counts: Record<string,number> = {};
    for (const [task] of questions[0].choices.entries()) {
      for (const [scope] of questions[1].choices.entries()) {
        for (const [usage] of questions[2].choices.entries()) {
          const answers: Answers = [task,scope,usage];
          expect(complete(answers)).toBe(true);
          const band = estimateBand(answers);
          counts[band] = (counts[band] || 0) + 1;
          expect(estimateMemo(answers)).toContain(questions[0].choices[task]);
          expect(estimateMemo(answers)).toContain(questions[1].choices[scope]);
          expect(estimateMemo(answers)).toContain(questions[2].choices[usage]);
          if (scope === 2 || usage === 2) expect(band).toBe('custom');
          else if (answers.includes(3)) expect(band).toBe('unknown');
          else if (scope === 1 || task === 2) expect(band).toBe('workflow');
          else expect(band).toBe(task === 0 ? 'repair' : 'single');
        }
      }
    }
    expect(counts).toEqual({repair:2, single:2, workflow:8, custom:28, unknown:24});
  });
  it('空欄、想定外の型、余分な項目を拒否', () => {
    for (const invalid of [null,[],[0,0],[-1,0,0],[1,4,0],[1,0,0,0],['0',1,2],[0,0.5,1],Array(3)]) {
      expect(complete(invalid)).toBe(false);
    }
  });
  it('相談元はツール13本または料金診断に限る', () => {
    for (const value of [null, '', 'constructor', 'monthly-stock','schedule-demo','unknown', 'sales']) {
      expect(estimateSource(value)).toBe('price-check');
    }
    expect(contactSource('price-check')).toBe('ti-automation-studio:page:price-check');
    expect(contactSource(estimateSource('csv-check'))).toBe('ti-automation-studio:tool:csv-check');
  });
});

describe('別ページへの回答引き継ぎ', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  it('選択肢の番号だけを同じ相談元で1回だけ使用し、10分を過ぎた回答は破棄', () => {
    let raw = '';
    vi.stubGlobal('sessionStorage', {
      getItem: () => raw, removeItem: () => {raw = '';}, setItem: (_:string,v:string) => {raw = v;},
    });
    const clock = vi.spyOn(Date,'now').mockReturnValue(1000);
    const save = () => passEstimate('excel-links', [0,0,1]);
    expect(save()).toBe(true);
    expect(JSON.parse(raw)).toEqual({at:1000, source:'excel-links', answers:[0,0,1]});
    expect(takeEstimate('excel-links')).toEqual([0,0,1]);
    expect(takeEstimate('excel-links')).toBeNull();
    save();
    expect(takeEstimate('price-check')).toBeNull();
    expect(raw).toBe('');
    save();
    clock.mockReturnValue(601000);
    expect(takeEstimate('excel-links')).toBeNull();
    raw = 'broken';
    expect(takeEstimate('excel-links')).toBeNull();
    raw = JSON.stringify({source:'excel-links',at:601000,answers:[1,2,'text']});
    expect(takeEstimate('excel-links')).toBeNull();
  });
  it('保存が許可されていない端末でもメモは手動でコピーできる', () => {
    vi.stubGlobal('sessionStorage', null);
    expect(passEstimate('price-check',[0,0,0])).toBe(false);
    expect(takeEstimate('price-check')).toBeNull();
    expect(estimateMemo([0,0,0])).toContain('今あるExcelマクロ');
  });
});
