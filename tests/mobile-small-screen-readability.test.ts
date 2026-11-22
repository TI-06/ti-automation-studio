import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
const read=(p:string)=>readFileSync(new URL(p,import.meta.url),'utf8');
describe('最小幅の日本語表示',()=>{
 it('開発事例の320px表示に幅の下限を作らない',()=>{
  const css=read('../src/styles/portfolio.css');
  expect(css).toContain('.portfolio-section-head { grid-template-columns: minmax(0, 1fr); }');
  expect(css).toContain('.portfolio-section-head > * { min-width: 0; }');
  expect(css).toContain('overflow-wrap: anywhere;');
 });
 it('運営者と読みものの見出しはスマホで言葉を途中で切らない',()=>{
  const about=read('../src/pages/about.astro');
  const stories=read('../src/pages/stories/index.astro');
  expect(about).toContain('br class="about-v2-mobile-br"');
  expect(stories).toContain('br class="stories-mobile-br"');
  expect(read('../src/styles/about-editorial.css')).toContain('br.about-v2-mobile-br { display: inline; }');
  expect(read('../src/styles/stories.css')).toContain('.stories-mobile-br { display: inline; }');
 });
});
