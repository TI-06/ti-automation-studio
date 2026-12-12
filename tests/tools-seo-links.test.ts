import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const page = (name: string) => readFileSync(new URL(`../src/pages/tools/${name}.astro`, import.meta.url), 'utf-8');
const excel = page('excel-diff');
const cleaner = page('data-cleaner');
const dashboard = page('dashboard-builder');
const diagnosis = page('automation-diagnosis');

describe('公開ツールSEO・内部リンク', () => {
  it('説明欄から相談する場合もツール別の相談内容を引き継ぐ', () => {
    for (const [slug, source] of Object.entries({'excel-diff': excel, 'data-cleaner': cleaner, 'dashboard-builder': dashboard, 'automation-diagnosis': diagnosis})) {
      expect(source).toContain("href={toolContactHref('" + slug + "')}");
    }
  });

  it('ダッシュボードと自動化診断は具体的な業務例と関連ガイドを持つ', () => {
    expect(dashboard).toContain('店舗別の売上データから月次報告用のグラフを作る');
    expect(dashboard).toContain('href="/solutions/excel-monthly-aggregation/"');
    expect(diagnosis).toContain('年間48時間・9万6,000円相当');
    expect(diagnosis).toContain('href="/solutions/manual-work-automation/"');
  });
  it('FAQ本文を持つ4ページにFAQPageを持たせる', () => {
    [excel, cleaner, dashboard, diagnosis].forEach((source) => expect(source).toContain("'@type': 'FAQPage'"));
  });

  it('Excel差分からデータ整理と自動化診断へ移動できる', () => {
    expect(excel).toContain('href="/tools/data-cleaner"');
    expect(excel).toContain('href="/tools/automation-diagnosis"');
  });

  it('データ整理からExcel差分・ダッシュボード・自動化診断へ移動できる', () => {
    expect(cleaner).toContain('href="/tools/excel-diff"');
    expect(cleaner).toContain('href="/tools/dashboard-builder"');
    expect(cleaner).toContain('href="/tools/automation-diagnosis"');
  });

  it('ダッシュボードからデータ整理と自動化診断へ移動できる', () => {
    expect(dashboard).toContain('href="/tools/data-cleaner"');
    expect(dashboard).toContain('href="/tools/automation-diagnosis"');
  });

  it('自動化診断からExcel差分・データ整理・ダッシュボードへ移動できる', () => {
    expect(diagnosis).toContain('href="/tools/excel-diff"');
    expect(diagnosis).toContain('href="/tools/data-cleaner"');
    expect(diagnosis).toContain('href="/tools/dashboard-builder"');
  });
});
