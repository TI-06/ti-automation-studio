import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
const source = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');
const homeSource = source('../src/pages/index.astro');
const layoutSource = source('../src/layouts/BaseLayout.astro');
const aboutSource = source('../src/pages/about.astro');
describe('運営者への導線', () => {
  it('トップとナビから運営者のページへ移動できる', () => {
    expect(homeSource).toContain('href="/about"');
    expect(layoutSource).toContain('href="/about"');
  });
  it('運営者紹介には公開プロフィール・実績・連絡先を掲載する', () => {
    expect(existsSync(new URL('../src/pages/about.astro', import.meta.url))).toBe(true);
    expect(aboutSource).toContain('運営者について');
    expect(aboutSource).toContain('たく０６');
    expect(aboutSource).toContain('開発経験');
    expect(aboutSource).toContain('selectedWorks');
    expect(aboutSource).toContain('https://coconala.com/users/5379632');
    expect(aboutSource).toContain('/contact/');
  });
  it('本人の構造化データと運営者紹介固有のCSSがある', () => {
    expect(aboutSource).toContain("'@type': 'Person'");
    expect(aboutSource).toContain("name: 'たく０６'");
    expect(aboutSource).toContain("import '../styles/about-editorial.css'");
  });
});
