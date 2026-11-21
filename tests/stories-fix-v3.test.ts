import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { stories } from '../src/data/stories';
const slugs = ['mobile-business-forms','development-quote-scope','excel-csv-cleanup'];
describe('読みもの3件の見切れた画像を差し替え', () => {
 it('記事と本文で同じ新画像を使い、軽量・相互に別画像', () => {
  const hashes = new Set<string>();
  for (const slug of slugs) {
   const story = stories.find(x=>x.slug===slug);
   expect(story).toBeDefined();
   if (!story) continue;
   expect(story.hero).toBe(`/eyecatches/${slug==='mobile-business-forms'?'stories-v3':'stories-v4'}/${slug}.webp`);
   const bytes=readFileSync(new URL(`../public${story.hero}`,import.meta.url));
   expect(bytes.toString('ascii',0,4)).toBe('RIFF');
   expect(bytes.toString('ascii',8,12)).toBe('WEBP');
   expect(bytes.length).toBeLessThan(80000);
   hashes.add(createHash('sha256').update(bytes).digest('hex'));
   expect(story.blocks.filter(b=>b.type==='figure').every(b=>b.type==='figure'&&b.src===story.hero)).toBe(true);
  }
  expect(hashes.size).toBe(3);
 });
});
