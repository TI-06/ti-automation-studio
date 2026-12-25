import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
const read=(path:string)=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
describe('日本語の文字組みと画面画像',()=>{
 it('トップの見出しは短い二つの文節で構成する',()=>{
   const home=read('src/pages/index.astro');
   expect(home).toContain('Excelの自動化から、');
   expect(home).toContain('社内システム開発まで。');
   expect(home).toContain('shortWorkTitles');
 });
 it('画像の縦横比を維持し、見切れを防ぐ',()=>{
   const css=read('src/styles/visual-clarity.css');
   expect(css).toContain('body .tool-card-preview');
   expect(css).toContain('aspect-ratio:16/10');
   expect(css).toContain('object-fit:contain');
   expect(css).toContain('body .home-work-visual');
   expect(css).toContain('body .portfolio-card-visual img');
 });
 it('共通レイアウトから軽量なCSSを読み込む',()=>{
   expect(read('src/layouts/BaseLayout.astro')).toContain("import '../styles/premium-theme.css'");
   expect(read('scripts/visual-audit.mjs')).toContain('image is cropped');
 });
});