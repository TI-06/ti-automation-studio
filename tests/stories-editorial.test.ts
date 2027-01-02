import {fieldStories} from '../src/data/field-stories';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {stories,storyCategories} from '../src/data/stories';
const read=(p:string)=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const list=read('src/pages/stories/index.astro');
const detail=read('src/pages/stories/[slug].astro');
const layout=read('src/layouts/BaseLayout.astro');
const map=read('src/pages/sitemap.xml.ts');
describe('読みもの23本の品質と導線',()=>{
 it('技術ガイドと内容が重複しないジャンル別の記事を揃える',()=>{
  expect(stories.length).toBe(23);
  expect(storyCategories.length).toBe(6);
  expect(new Set(stories.map(s=>s.slug)).size).toBe(stories.length);
  for(const cat of storyCategories)expect(stories.filter(s=>s.category===cat).length).toBeGreaterThanOrEqual(2);
 });
 it('各記事は見出し・具体例・画像を備え、本文が短すぎない',()=>{
  for(const s of stories){
    expect(s.title.length).toBeGreaterThan(11);
    expect(s.description.length).toBeGreaterThan(30);
    expect(s.lead.length).toBeGreaterThan(35);
    expect(s.blocks.filter(b=>b.type==='h2').length).toBeGreaterThanOrEqual(3);
    expect(s.blocks.filter(b=>b.type==='p').length).toBeGreaterThanOrEqual(7);
    expect(s.blocks.some(b=>b.type==='figure')).toBe(true);
    expect(s.blocks.map(b=>b.type==='p'?b.text:'').join('').length).toBeGreaterThan(700);
    expect(s.publishedAt).toBe(s.slug==='inventory-by-bin' ? '2027-01-02' : s.slug==='shipping-notice-check' ? '2027-01-01' : s.slug==='photo-ledger-duplicates' ? '2026-12-31' : fieldStories.includes(s) ? '2026-12-27' : '2026-11-21');
  }
 });
 it('記事ごとの軽量WebP画像は内容に合う代替文字と注記を持つ',()=>{
  for(const s of stories){
    expect(s.hero).toBe('/eyecatches/'+(new Set(['development-quote-scope','excel-csv-cleanup','tool-not-selling']).has(s.slug)?'stories-v4':(s.slug==='mobile-business-forms'?'stories-v3':'stories-v2'))+'/'+s.slug+'.webp');
    const file=new URL('../public'+s.hero,import.meta.url);
    expect(existsSync(file)).toBe(true);
    const bytes=readFileSync(file);
    expect(bytes.toString('ascii',0,4)).toBe('RIFF');
    expect(bytes.toString('ascii',8,12)).toBe('WEBP');
    expect(statSync(file).size).toBeLessThan(160000);
    expect(s.heroAlt.length).toBeGreaterThan(10);
    expect(s.heroCaption.trim().length).toBeGreaterThan(10);
    expect(s.heroCaption).not.toContain('公開用');
    for(const block of s.blocks.filter(b=>b.type==='figure')){
      if(block.type==='figure'){
        expect(block.src).toBe(s.hero);
        expect(block.alt.length).toBeGreaterThan(15);
        expect(block.caption.length).toBeGreaterThan(20);
      }
    }
  }
 });
 it('記事・一覧・検索用の情報をページに設定',()=>{
  expect(list).toContain('<StoryCard story={story}');
  expect(detail).toContain("export const prerender = true");
  expect(detail).toContain("datePublished:story.publishedAt");
  expect(detail).toContain("canonical={storyUrl}");
  expect(detail).toContain('aria-label="記事中の比較表"');
  expect(detail).toContain('loading="lazy"');
  expect(layout).toContain('href="/stories/"');
  expect(map).toContain("...stories.map((story) => `/stories/${story.slug}/`)");
 });
});
