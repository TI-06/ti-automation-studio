import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { stories } from '../src/data/stories';
import { works } from '../src/data/works';
import { solutions } from '../src/data/solutions';
const source = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

describe('開発事例・読みもの・技術ガイドのアイキャッチ', () => {
  it('41記事すべてに表示可能な画像がある', () => {
    const images = [
      ...stories.map((story) => story.hero),
      ...works.map((work) => work.visual),
      ...solutions.map((guide) => `/eyecatches/guides/${guide.slug}.webp`),
    ];
    expect(stories).toHaveLength(13);
    expect(works).toHaveLength(8);
    expect(solutions).toHaveLength(20);
    expect(images).toHaveLength(41);
    expect(new Set(images).size).toBe(41);
    for (const image of images) {
      expect(image).toMatch(/^\/eyecatches\/(stories-v2|stories-v3|stories-v4|works-v2|guides)\/[a-z0-9-]+\.webp$/);
      const f = new URL(`../public${image}`, import.meta.url);
      expect(existsSync(f), image).toBe(true);
      const bytes = readFileSync(f);
      expect(bytes.toString('ascii', 0, 4)).toBe('RIFF');
      expect(bytes.toString('ascii', 8, 12)).toBe('WEBP');
      expect(statSync(f).size, image).toBeLessThan(160_000);
    }
  });
  it('読みものの本文内に置いた画像も新しいものに差し替えている', () => {
    for (const story of stories) {
      const figures = story.blocks.filter((block) => block.type === 'figure');
      for (const figure of figures) {
        if (figure.type === 'figure') {
          expect(figure.src).toBe(story.hero);
        }
      }
    }
  });
  it('画像の説明と表示指定が一覧と本文にある', () => {
    expect(source('../src/pages/solutions/index.astro')).toContain('solution-card-image');
    expect(source('../src/pages/solutions/[slug].astro')).toContain('src={guideImage}');
    expect(source('../src/pages/works/[slug].astro')).toContain('src={work.visual}');
    expect(source('../src/components/StoryCard.astro')).toContain('src={story.hero}');
  });
});
