import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { stories } from '../src/data/stories';

const replaced = ['development-quote-scope','excel-csv-cleanup','tool-not-selling'];

describe('読みもの3記事の画像を刷新', () => {
  it('各記事で専用画像を使い、一覧・本文とも同じ新画像に切り替わっている', () => {
    const hashes = new Set<string>();
    let totalBytes = 0;
    for (const slug of replaced) {
      const story = stories.find((item) => item.slug === slug);
      expect(story).toBeDefined();
      if (!story) continue;
      expect(story.hero).toBe(`/eyecatches/stories-v4/${slug}.webp`);
      const buffer = readFileSync(new URL(`../public${story.hero}`, import.meta.url));
      expect(buffer.toString('ascii', 0, 4)).toBe('RIFF');
      expect(buffer.toString('ascii', 8, 12)).toBe('WEBP');
      expect(buffer.byteLength).toBeLessThan(100_000);
      totalBytes += buffer.byteLength;
      hashes.add(createHash('sha256').update(buffer).digest('hex'));
      expect(story.blocks.filter((block) => block.type === 'figure').every((block) => block.type === 'figure' && block.src === story.hero)).toBe(true);
    }
    expect(hashes.size).toBe(3);
    expect(totalBytes).toBeLessThan(225_000);
  });
});
