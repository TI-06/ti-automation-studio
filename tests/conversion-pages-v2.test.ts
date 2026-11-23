import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
const read = (path: string) => readFileSync(new URL('../'+path,import.meta.url),'utf8');
const price=read('src/pages/price.astro');
const works=read('src/pages/works/index.astro');
const contact=read('src/pages/contact.astro');
const home=read('src/pages/index.astro');
describe('初めての訪問者に伝わる受注導線',()=>{
 it('料金は冒頭で従来の金額を全件表示し概算と明記',()=>{
  expect(price.indexOf('price-firstview-grid')).toBeLessThan(price.indexOf('見積金額が変わる主なポイント'));
  for(const p of ['1〜5万円程度','3〜10万円程度','10〜30万円程度','個別見積'])expect(price).toContain(p);
  expect(price).toContain('表示金額は概算です');
  expect(price).toContain('grid-template-columns:repeat(4,minmax(0,1fr))');
 });
 it('開発事例は課題より改善を先に見せ、公開用画像だと説明',()=>{
  expect(works.indexOf('<div class="portfolio-impact-first">')).toBeLessThan(works.indexOf('<span>改善前の課題</span>'));
  expect(works).toContain('{work.impact[0]}');
  expect(works).toContain('画面構成イメージ');
  expect(works).toContain('掲載画像について');
 });
 it('相談フォームが説明一覧より先に読める',()=>{
  expect(contact.indexOf('contact-form-panel')).toBeLessThan(contact.indexOf('contact-aside'));
  expect(contact).toContain('id="contact-form"');
  expect(contact).toContain('id="email"');
  expect(contact).toContain('id="problem"');
  expect(contact).toContain('id="consent"');
  expect(read('src/styles/global.css')).toContain('.contact-layout > .contact-form-panel');
 });
 it('トップは実績と費用を早めに見せ、重複する説明カードを整理',()=>{
  expect(home).toContain('class="btn btn-primary" href="/contact">開発について相談する');
  expect(home).toContain('href="/price">料金の目安を見る');
  expect(home).toContain('class="home-work-outcome"');
  expect(home).not.toContain('premium-requests-section');
  expect(home).toContain('href="/tools"');
 });
});
