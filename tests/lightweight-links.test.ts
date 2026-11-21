import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
const read=(p:string)=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const home=read('src/pages/index.astro');
const css=read('src/styles/redesign.css');
const icon=read('src/components/Icon.astro');
const services=read('src/pages/services/index.astro');
describe('軽量な画像・アイコン付きリンク',()=>{
  it('目的別入口とサービスにSVGアイコンを用い、文字リンクは残す',()=>{
    expect(home).toContain('import Icon from');
    expect(home).toContain('name="briefcase"');
    expect(home).toContain('name="tools"');
    expect(home).toContain('service-feature-icon');
    expect(home).toContain('href="/works"');
    expect(home).toContain('href="/tools"');
    expect(icon).toContain('aria-hidden="true"');
  });
  it('外部アイコンライブラリや実行時JavaScriptを増やさない',()=>{
    expect(icon).not.toMatch(/<script|import\s+.*from ['"](?:lucide|iconify)/i);
    expect(icon).toContain('stroke="currentColor"');
    expect(css).toContain('.audience-card-icon');
  });
  it('下部画像は遅延読込、スマホのリンクはコンパクトな表示',()=>{
    expect(home).toContain('loading="lazy" decoding="async"');
    expect(services).toContain("index === 0 ? 'eager' : 'lazy'");
    expect(css).toContain('body .hero .hero-actions a[href="/works"]');
  });
});
