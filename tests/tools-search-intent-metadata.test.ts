import { readFileSync } from 'node:fs';
import { describe,expect,it } from 'vitest';
const cases = [
 ['index','Excel・CSVの無料ツール｜差分比較・データ整理・グラフ作成'],
 ['excel-diff','Excel差分比較ツール 無料｜2つのファイルの変更箇所・数式を確認'],
 ['data-cleaner','CSV・Excelデータ整理 無料｜重複・空白・全角半角を修正'],
 ['dashboard-builder','Excel・CSVグラフ作成 無料｜ダッシュボードを自動作成'],
 ['automation-diagnosis','業務自動化診断 無料｜作業時間・削減工数を試算']
] as const;
describe('無料ツールの検索結果向けタイトル',()=>{
 it('用途ごとに異なる検索タイトルを用意',()=>{
  for(const [slug,title] of cases){
   const src=readFileSync(new URL('../src/pages/tools/'+slug+'.astro',import.meta.url),'utf8');
   const match=src.slice(src.indexOf('<BaseLayout'),src.indexOf('>',src.indexOf('<BaseLayout'))+1);
   expect(match).toContain('title="'+title+'"');
   expect(match).toContain('canonical={canonical}');
   expect(match).toContain('structuredData={structuredData}');
  }
 });
});
