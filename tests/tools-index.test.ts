import {readFileSync,existsSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {publishedTools} from '../src/data/tools';
const source=readFileSync(new URL('../src/pages/tools/index.astro',import.meta.url),'utf8');
describe('公開ツール一覧',()=>{
 it('用途と利用条件、4つの入口を日本語で示す',()=>{
  for(const label of ['Excel・CSVの無料ツール','登録不要','このツールを使う','目的から選ぶ','Excelの差分比較','CSV・Excelの重複チェック','売上グラフの作成','業務自動化の診断','商品コード','行を特定する列で比較']){
    expect(source).toContain(label);
  }
  for(const slug of ['excel-diff','data-cleaner','dashboard-builder','automation-diagnosis'])expect(source).toContain('href="/tools/'+slug+'"');
  expect(source).toContain('tool.processing');
  expect(source).toContain('tool.features');
  expect(source).toContain('tool.href');
  expect(source).toContain('shortToolTitles');
 });
 it('専用SVG画像は縦横比を維持し遅延読込できる',()=>{
  expect(source).toContain('src={tool.visual}');
  expect(source).toContain('alt={tool.visualAlt ?? tool.title}');
  expect(source).toContain('loading="lazy"');
  expect(source).toContain('object-fit:contain');
  expect(source).toContain('aspect-ratio:16/10');
  expect(source).not.toContain('font-size:.64rem');
  expect(publishedTools).toHaveLength(4);
  for(const item of publishedTools){
   expect(item.visual).toMatch(/\.svg$/);
   expect(existsSync(new URL('../public'+item.visual,import.meta.url))).toBe(true);
   const svg=readFileSync(new URL('../public'+item.visual,import.meta.url),'utf8');
   expect(svg).toContain('<title');expect(svg).toContain('<desc');
  }
 });
 it('ツールの案内はリンクと画像だけで表示できる',()=>{
  expect(source).toContain('href={tool.href}');
  expect(source).toContain('tool-product-preview');
  expect(source).not.toContain('dashboard-builder-preview');
 });
});