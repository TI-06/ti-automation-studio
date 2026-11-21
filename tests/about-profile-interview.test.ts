import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const about = readFileSync(new URL('../src/pages/about.astro', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/styles/about-editorial.css', import.meta.url), 'utf8');

describe('ヒアリング反映済みの運営者紹介', () => {
  it('経験15年と担当業界を正確に表示する', () => {
    expect(about).toContain('SE経験</span><strong>15年');
    for (const industry of ['建設・工事', '物流・運送', '小売・EC']) {
      expect(about).toContain(industry);
    }
    expect(about).not.toContain('約10年');
  });
  it('印象に残った実案件と確認済みの改善を示す', () => {
    expect(about).toContain('建設業の請求書・経費精算を、ExcelからWebへ。');
    for (const benefit of ['スマートフォンから入力・確認', '入力ミスや確認漏れ', '転記・集計作業', '帳票の作成・印刷']) {
      expect(about).toContain(benefit);
    }
    expect(about).toContain('公開用に再構成した');
  });
  it('連絡方法、見積もり、納品後の対応範囲を説明する', () => {
    for (const term of ['ココナラのメッセージ', 'オンライン', '画面やデモ', '不具合の修正', '別途お見積もり', '継続的な保守']) {
      expect(about).toContain(term);
    }
    expect(about).toContain('href="/contact/"');
    expect(about).toContain('href="/price/"');
  });
  it('公開名とプロフィール画像を変えず、画像・スクリプトを追加しない', () => {
    expect(about).toContain("name: 'たく０６'");
    expect(about).toContain('about-v2-avatar');
    expect(about).not.toContain('顔写真');
    expect(css).toContain('@media(max-width:650px)');
    expect(css).not.toContain('background-image:url(');
  });
});
