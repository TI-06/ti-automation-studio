import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { directory } from '../src/data/tool-directory';
import { presentations, toolPresentation } from '../src/data/tool-presentations';
import { works } from '../src/data/works';
import { estimateSource } from '../src/lib/estimate';

describe('ツール別の事例と専用画像', () => {
  it('12本すべてに実在する事例と説明、料金の相談元がある', () => {
    expect(Object.keys(presentations).sort()).toEqual(directory.map(d => d.slug).sort());
    for (const {slug} of directory) {
      const p = toolPresentation(slug)!;
      expect(works.some(work => work.slug === p.work)).toBe(true);
      expect(p.connection.length).toBeGreaterThan(25);
      expect(p.imageAlt.length).toBeGreaterThan(10);
      expect(estimateSource(slug)).toBe(slug);
    }
    expect(toolPresentation('constructor')).toBeNull();
    expect(toolPresentation('../index')).toBeNull();
  });
  it('共有用JPEGと一覧用WebPがそれぞれ12種類あり、軽量な画像を一覧に使用する', () => {
    const images = new Set<string>();
    const read = (path:string) => readFileSync(new URL('../public'+path, import.meta.url));
    for (const {slug, thumbnail} of directory) {
      const jpeg = read(toolPresentation(slug)!.cover);
      const webp = read(thumbnail);
      expect(jpeg.readUInt16BE(0)).toBe(0xffd8);
      expect(webp.toString('ascii',8,12)).toBe('WEBP');
      expect(webp.length).toBeLessThan(65_536);
      expect(jpeg.length).toBeLessThan(245_760);
      images.add(jpeg.toString('base64'));
      images.add(webp.toString('base64'));
    }
    expect(images.size).toBe(24);
  });
});
