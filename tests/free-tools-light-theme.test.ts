import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
const read=(p:string)=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const css=read('src/styles/free-tools-light.css');
describe('無料ツールの明るいデザインと導線',()=>{
 it('4ツールと一覧に共通の明るいCSSが適用される',()=>{
  for(const p of ['index','excel-diff','data-cleaner','dashboard-builder','automation-diagnosis']){
   expect(read('src/pages/tools/'+p+'.astro')).toContain("import '../../styles/free-tools-light.css'");
  }
  expect(css).toContain('body .tool-page .tool-workspace');
  expect(css).toContain('body .tool-page .dashboard-app');
  expect(css).toContain('body .tool-page .diagnosis-app');
  expect(css).toContain('background:#fff;');
 });
 it('一覧は冒頭の余白が小さく、スマホ目的別リンクが二列',()=>{
  expect(css).toContain('body .page-hero.tools-product-hero');
  expect(css).toContain('grid-template-columns:repeat(2,minmax(0,1fr))');
  expect(read('src/pages/tools/index.astro')).toContain('class="tools-purpose-grid"');
 });
 it('トップの無料ツールに明確な「無料で使う」を追加',()=>{
  expect(read('src/pages/index.astro')).toContain('class="home-free-tool-cta"');
 });
 it('グラフの文字色と保存する画像の背景が白地に対応',()=>{
  expect(read('src/scripts/tools/dashboard-builder/charts.ts')).toContain("const TEXT = '#234537'");
  expect(read('src/scripts/tools/dashboard-builder/charts.ts')).toContain("const MUTED = '#4f6659'");
  expect(read('src/scripts/tools/dashboard-builder/export-client.ts')).toContain("backgroundColor: '#ffffff'");
 });
});
