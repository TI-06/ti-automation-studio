import { toolPresentation } from './tool-presentations';
import { checks } from './file-checks';
import { sectors } from './industries';
import { publishedTools } from './tools';
import { jobs } from '../workbench/catalog.mjs';

// The same order is used for the visible catalogue and the ItemList.
export const groups = ['比較・集計', 'ファイル診断', '業種別'] as const;
const tasks: Record<string, [string, string, string]> = {
  'excel-diff': ['Excelの差分比較', '新旧の価格表を商品コードで突き合わせ、単価や数式の変更を探す。', 'エクセル 違い 比べる 差異 照合 変更箇所'],
  'data-cleaner': ['CSV・Excelの重複チェック', '名簿の重複行や余分な空白を探して、表記をそろえる。', 'エクセル 削除 クレンジング 整理 全角 半角 スペース'],
  'dashboard-builder': ['売上グラフの作成', '売上表から店舗別の合計や月ごとの推移をグラフにする。', 'エクセル 可視化 集計 ダッシュボード'],
  'automation-diagnosis': ['業務自動化の診断', '繰り返す転記にかかる時間と、自動化で減らせる工数を試算する。', '削減 コスト 費用 対効果'],
  'excel-health': ['Excelが重い原因を調べる', '開くのが遅いファイルから、数式や空の書式が多いシートを探す。', 'エクセル 重さ 軽く 容量 サイズ'],
  'excel-links': ['Excelの外部リンクを探す', 'リンクの更新を求められるとき、別ブックを参照するセルを探す。', 'エクセル 参照元 解除 警告 去年'],
  'csv-check': ['CSV取込エラー診断', '取り込みが止まる行の列ずれや、引用符の閉じ忘れを調べる。', 'インポート 読み込み 取込 列数 カンマ'],
  'crew-plan': ['現場の応援人数を計算', '午前・午後の二重配置を確認し、工種ごとに足りない人数を出す。', 'シフト 工程 人手不足 作業員'],
  'freight-audit': ['運賃請求のCSV照合', '送り状番号で予定運賃と請求額を比べ、差額や片側だけの明細を探す。', '物流 配送 送料 運送 宅配便 突合 運賃チェック EC 発送 伝票番号'],
  'delivery-audit': ['分納・返品と請求の照合', '出荷から返品を引き、納品残と請求数量の差を注文ごとに確認する。', '売上 赤伝 請求書 突合 卸売'],
  'order-converter': ['品番と箱数の変換', '取引先の品番に変換し、入数から箱数とバラ数を計算する。', '端数 物流 出荷 注文 商品コード'],
  'bakery-plan': ['仕込みと材料の発注計算', '製造予定とレシピから、仕込み時刻までに足りない材料を計算する。', 'パン 菓子 仕入れ 在庫 飲食'],
  'stay-cleaning': ['予約変更と清掃漏れの確認', '延泊やキャンセルで、清掃指示を変える必要がある部屋を探す。', 'ホテル 民泊 客室 取消'],
};
function entry(slug: string, group: typeof groups[number], label: string, formats: string) {
  const [title, description, keywords] = tasks[slug];
  const sector = sectors.find(s => s.tool === slug);
  const art = toolPresentation(slug);
  if (!art) throw new Error('ツール画像がありません ' + slug);
  return {slug, group, label, formats, title, description, keywords, sector, thumbnail: art.thumbnail, href: '/tools/' + slug};
}
export const directory = [
  ...publishedTools.map(t => entry(t.slug, groups[0], groups[0], t.formats.join(' / ') || '質問に回答')),
  ...Object.entries(checks).map(([slug, c]) => entry(slug, groups[1], groups[1], c.ext.replaceAll('.', '').replace(',', ' / ').toUpperCase())),
  entry('freight-audit', groups[2], '物流・EC', 'CSV → Excel / CSV'),
  ...jobs.map(j => entry(j.slug, groups[2], j.sector, 'Excel / CSV')),
];
