import { readFileSync, existsSync, statSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { solutions } from '../src/data/solutions';
const source = readFileSync(new URL('../src/pages/solutions/[slug].astro', import.meta.url), 'utf8');
describe('技術ガイド20本のアイキャッチと導線', () => {
  it('各記事に個別の軽量WebP画像がある', () => {
    expect(solutions).toHaveLength(20);
    for (const solution of solutions) {
      const file = new URL(`../public/eyecatches/guides/${solution.slug}.webp`, import.meta.url);
      expect(existsSync(file), solution.slug).toBe(true);
      const bytes = readFileSync(file);
      expect(bytes.toString('ascii', 0, 4)).toBe('RIFF');
      expect(bytes.toString('ascii', 8, 12)).toBe('WEBP');
      expect(statSync(file).size).toBeLessThan(160_000);
    }
  });
  it('画像・比較表・関連読みものに対応している', () => {
    expect(source).toContain('src={guideImage}');
    expect(source).toContain('/eyecatches/guides/');
    expect(source).toContain('width="1200" height="675"');
    expect(source).toContain('solution-method-table');
    expect(source).toContain('relatedStory');
    expect(source).toContain("dateModified: significantUpdates[");
    expect(source).toContain("?? '2026-11-21'");
  });
});
