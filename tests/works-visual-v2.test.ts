import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { works } from '../src/data/works';
const css = readFileSync(new URL('../src/styles/portfolio.css', import.meta.url), 'utf8');
describe('開発事例8件の軽量な画像', () => {
 it('8件すべてが別画像で、スマホでも軽く読み込める', () => {
  const hashes = new Set<string>(); let total = 0;
  expect(works).toHaveLength(8);
  for (const work of works) {
   expect(work.visual).toBe(`/eyecatches/works-v2/${work.slug}.webp`);
   const bytes = readFileSync(new URL(`../public${work.visual}`, import.meta.url));
   expect(bytes.toString('ascii',0,4)).toBe('RIFF');
   expect(bytes.toString('ascii',8,12)).toBe('WEBP');
   expect(bytes.length).toBeLessThan(80000);
   hashes.add(createHash('sha256').update(bytes).digest('hex')); total += bytes.length;
   expect(work.visualAlt.length).toBeGreaterThan(23);
  }
  expect(hashes.size).toBe(8); expect(total).toBeLessThan(450000);
 });
 it('一覧、トップ、詳細で画像が途中で切れない',()=>{
   expect(css).toContain('.portfolio-featured-card .portfolio-card-visual img,.portfolio-case-card .portfolio-card-visual img,.case-visual-frame img,.home-work-visual img { object-fit: contain; object-position: center; }');
   expect(css).toContain('aspect-ratio: 16 / 9;');
 });
});
