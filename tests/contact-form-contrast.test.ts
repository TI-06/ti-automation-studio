import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('問い合わせ入力欄の視認性',()=>{
 const css=readFileSync(new URL('../src/styles/global.css',import.meta.url),'utf8');
 it('明るい背景と十分に濃い文字色を使い、黒い旧背景に戻さない',()=>{
  const start=css.indexOf('.contact-layout .field input,\n.contact-layout .field select,\n.contact-layout .field textarea {');
  expect(start).toBeGreaterThan(-1);
  const end=css.indexOf('\n}',start);
  const snippet=css.slice(start,end+2);
  expect(snippet).toContain('background: #ffffff');
  expect(snippet).toContain('color: #18392d');
  expect(snippet).not.toContain('background: #14171b');
 });
 it('必須項目のラベルとキーボードフォーカスが見える',()=>{
  expect(css).toContain('.contact-layout .field label {');
  expect(css).toContain('outline: 2px solid #1d6056;');
  expect(css).toContain('.contact-layout .field textarea::placeholder');
 });
});
