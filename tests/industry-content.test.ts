import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { stories } from '../src/data/stories';
import { publishedTools } from '../src/data/tools';
const read=(p:string)=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
describe('業種別の実務コンテンツ',()=>{
  it('既存の建設・Excel事例に具体的な検討手順を追加する',()=>{
    const source=read('src/pages/works/[slug].astro');
    expect(source).toContain("work.slug === 'construction-site-operations'");
    expect(source).toContain('安全に関わる判断や確認は担当者に残します');
    expect(source).toContain("work.slug === 'excel-business-application'");
    expect(source).toContain('href="/tools/excel-diff"');
  });
  it('車両管理は開発中の表示を維持して既存記事へ案内する',()=>{
    const page=read('src/pages/works/index.astro');
    expect(page).toContain('開発中・未納品');
    expect(page).toContain('href="/stories/vehicle-register-first/"');
    const story=stories.find(s=>s.slug==='vehicle-register-first');
    expect(story?.blocks.some(b=>b.type==='h2' && b.text.includes('事業部別の修理費'))).toBe(true);
    expect(publishedTools.some(t=>t.slug===story?.relatedToolSlug)).toBe(true);
  });
});
