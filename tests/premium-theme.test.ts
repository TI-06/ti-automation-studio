import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
const read=(path:string)=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const css=read('src/styles/premium-theme.css');
const home=read('src/pages/index.astro');
const layout=read('src/layouts/BaseLayout.astro');
describe('高級感のある編集型デザイン',()=>{
 it('ブランドカラーとデザインは一つのスタイルへ統一する',()=>{
  for(const color of ['#F7F5F0','#17221F','#153F37','#1D6056','#A57E4B'])expect(css).toContain(color);
  expect(layout).toContain("import '../styles/premium-theme.css'");
  expect(layout).not.toContain("import '../styles/redesign.css'");
  expect(layout).not.toContain("import '../styles/growth-motion.css'");
 });
 it('受注と無料ツールの2つの入口、開発事例の見せ場を維持する',()=>{
  expect(home).toContain('class="audience-grid"');
  expect(home).toContain('href="/tools"');
  expect(home).toContain('href="/contact"');
  expect(home).toContain('premium-works-section');
  expect(home).toContain('premium-tools-section');
 });
 it('画像を切り取らず、日本語の実務画面を表示する',()=>{
  expect(css).toContain('object-fit:contain');
  expect(css).toContain('aspect-ratio:16/10');
  expect(home).toContain('/portfolio/new-billing.svg');
  expect(home).toContain('/portfolio/vehicle-management-sample.svg');
 });
 it('狭い画面と動きを減らす端末の設定を尊重する',()=>{
  expect(css).toContain('@media(max-width:640px)');
  expect(css).toContain('@media(prefers-reduced-motion:reduce)');
  expect(home).toContain('data-hero-showcase');
  expect(css).not.toContain('font-display:block');
 });
});
