import { readFileSync } from 'node:fs';
import { describe,expect,it } from 'vitest';
const source=(path:string)=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const home=source('src/pages/index.astro');
const css=source('src/styles/growth-motion.css');
describe('受注と無料ツールの集客を両立するトップページ',()=>{
  it('意味の薄い数値を廃止し、相談できる業務を示す',()=>{
    expect(home).not.toContain('class="container metrics"');
    expect(home).toContain('ExcelやGASの修正');
    expect(home).toContain('社内で使うシステムの開発');
    expect(home).toContain('運用に合わせた追加改修');
    expect(home).toContain('href="/works"');
    expect(home).toContain('href="/tools"');
    expect(home).toContain('href="/contact"');
  });
  it('実案件のサンプル3種類を選べ、切替は自動再生しない',()=>{
    expect(home).toContain('data-hero-showcase');
    expect(home).toContain('data-showcase-switcher');
    expect(home).toContain('data-scene-image');
    expect(home).toContain('aria-pressed');
    expect(home).toContain('/portfolio/new-billing.svg');
    expect(home).toContain('/portfolio/vehicle-management-sample.svg');
    expect(home).toContain('/portfolio/new-learner.svg');
    expect(home).toContain("button.addEventListener('click'");
    expect(home).not.toContain('setInterval(');
    expect(home).toContain('rotationTimer = window.setTimeout');
    expect(home).toContain('visibilitychange');
    expect(home).toContain('manuallySelected = true');
  });
  it('キャラクターを公式プロフィールと一緒に掲載',()=>{
    expect(home).toContain('ココナラで使用中のキャラクターアイコン');
    expect(home).toContain('https://coconala.com/users/5379632');
    expect(home).toContain('brand-avatar');
  });
  it('軽量なアニメーションと低刺激設定',()=>{
    expect(css).toContain('hero-window-float');
    expect(css).toContain('scene-timer');
    expect(css).toContain('.motion-pending.motion-visible');
    expect(css).toContain('prefers-reduced-motion:reduce');
    expect(css).toContain('.hero-showcase');
    expect(css).toContain('.benefit-grid');
    expect(css).toContain('color:#435973 !important;');
    expect(css).not.toContain('@import url');
  });
});
