import { readFileSync, existsSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { solutions } from '../src/data/solutions';
const source = readFileSync(new URL('../src/pages/solutions/[slug].astro', import.meta.url), 'utf8');
describe('技術ガイド20本の図解と導線', () => {
  it('各記事に専用図解があり、説明文も入っている', () => {
    expect(solutions).toHaveLength(20);
    for (const solution of solutions) {
      const file = new URL(`../public/guide-images/${solution.slug}.svg`, import.meta.url);
      expect(existsSync(file), solution.slug).toBe(true);
      expect(existsSync(new URL(`../public/guide-images/${solution.slug}-mobile.svg`, import.meta.url)), solution.slug + ' mobile').toBe(true);
      const svg = readFileSync(file, 'utf8');
      expect(svg).toContain('<svg');
      expect(svg).toContain('<title');
      expect(svg).toContain('<desc');
      expect(svg).toContain('</svg>');
      expect(svg).not.toContain('http://www.w3.org/1999/xhtml');
    }
  });
  it('記事は図解・比較表・関連読みものに対応している', () => {
    expect(source).toContain('src={guideImage}');
    expect(source).toContain('solution.slug}-mobile.svg');
    expect(source).toContain('solution-method-table');
    expect(source).toContain('relatedStory');
    expect(source).toContain("dateModified: '2026-11-21'");
  });
});
