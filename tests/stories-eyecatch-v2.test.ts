import { describe, it, expect } from 'vitest';
import { readFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { stories } from '../src/data/stories';
describe('読みもの13記事の専用アイキャッチ', () => {
  it('同じ画像を使い回さず記事本文と一覧で統一する', () => {
    const digests = new Set<string>();
    let total = 0;
    for (const story of stories) {
      expect(story.hero).toBe(`/eyecatches/${new Set(['development-quote-scope','excel-csv-cleanup','tool-not-selling']).has(story.slug) ? 'stories-v4' : (story.slug === 'mobile-business-forms' ? 'stories-v3' : 'stories-v2')}/${story.slug}.webp`);
      const file = new URL(`../public${story.hero}`, import.meta.url);
      const bytes = readFileSync(file);
      expect(bytes.toString('ascii',0,4)).toBe('RIFF');
      expect(bytes.toString('ascii',8,12)).toBe('WEBP');
      expect(bytes.byteLength).toBeLessThan(100000);
      digests.add(createHash('sha256').update(bytes).digest('hex'));
      total += statSync(file).size;
      expect(story.blocks.filter(b=>b.type==='figure').every(b=>b.type==='figure' && b.src===story.hero)).toBe(true);
    }
    expect(digests.size).toBe(13);
    expect(total).toBeLessThan(1000000);
  });
});
