import { describe, expect, it } from 'vitest';
import { stories } from '../src/data/stories';
import { solutionDeepDives } from '../src/data/solution-deep-dives';
import { significantUpdates } from '../src/data/content-updates';
describe('CSV取込前の確認と再取込',()=>{
  it('既存記事に6項目の確認表と二重登録の注意を掲載する',()=>{
    const story=stories.find(s=>s.slug==='csv-import-stops');
    expect(story?.updatedAt).toBe('2026-12-12');
    expect(story?.blocks.some(b=>b.type==='table' && b.rows.length===6)).toBe(true);
    expect(story?.blocks.some(b=>b.type==='p' && b.text.includes('失敗した20行だけ'))).toBe(true);
    expect(story?.relatedToolSlug).toBe('data-cleaner');
  });
  it('ガイドではエラー項目数とエラー行数を区別して更新日を管理する',()=>{
    expect(solutionDeepDives['csv-bulk-processing'].sections[1].checkpoint).toContain('エラー項目数とエラー行数');
    expect(significantUpdates['/solutions/csv-bulk-processing/']).toBe('2026-12-12');
  });
});
