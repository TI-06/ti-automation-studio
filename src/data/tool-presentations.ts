import type { ToolSource } from './tool-conversion';

type PublishedTool = Exclude<ToolSource, 'schedule-demo' | 'monthly-stock'>;
type Presentation = { imageAlt: string; work: string; connection: string };

// Only link to public projects. Describe the shared step, especially across industries.
export const presentations = {
  'excel-diff': {
    imageAlt: '新旧の表を並べ、変わったセルを虫眼鏡で確認する様子',
    work: 'excel-business-application',
    connection: '比較している表の計算式を残したい方へ。既存の計算を活かして、入力と転記をボタン操作にまとめた例です。',
  },
  'data-cleaner': {
    imageAlt: '重複した行の一方を消しゴムで消しているカード',
    work: 'bulk-data-processing',
    connection: '毎回同じルールで表記を直すなら、ファイルを一括で整え、不備のある行だけを取り出す方法があります。',
  },
  'dashboard-builder': {
    imageAlt: '売上の大きさと構成比を表す棒グラフと円グラフ',
    work: 'bulk-data-processing',
    connection: 'グラフにする前の集計に時間がかかる方へ。複数の表をまとめ、データを検証してから集計した例です。',
  },
  'automation-diagnosis': {
    imageAlt: '作業時間を表すストップウォッチと歯車、帳票の束',
    work: 'pdf-document-automation',
    connection: '繰り返し作業をどこまで減らせるか、入力済みのデータからPDFを作り、名前を付けて保存する例で確認できます。',
  },
  'excel-health': {
    imageAlt: 'ファイルの重さを表す、はかりに載った分厚い表の束',
    work: 'excel-business-application',
    connection: '複雑になったExcelを整理したい方へ。必要な計算は残して、普段使う操作を一画面にまとめた例です。',
  },
  'excel-links': {
    imageAlt: '外部参照を表す、鎖でつながった2冊の表',
    work: 'inventory-product-tool',
    connection: '商品情報が複数のファイルに分かれている方へ。管理画面にデータを集めながら、Excelでの一括編集も残した例です。',
  },
  'csv-check': {
    imageAlt: '取込時に確認が必要な行と黄色い注意マーク',
    work: 'bulk-data-processing',
    connection: '取り込みに失敗する行を毎回探していませんか。変換前に列と必須項目をチェックし、不備のある行を分けた例です。',
  },
  'crew-plan': {
    imageAlt: '作業員の配置を決める工程表と工事用ヘルメット',
    work: 'construction-site-operations',
    connection: '決めた配置を日誌にも書き直している方へ。工程表から担当者と作業内容を安全帳票に反映した例です。',
  },
  'freight-audit': {
    imageAlt: '緑の配送トラックと、運賃明細の差がある行を拡大する虫眼鏡',
    work: 'bulk-data-processing',
    connection: '複数社の明細を毎月同じ形に直す方へ。形式の違う表をまとめて処理し、不備のある行を分けた例です。',
  },
  'delivery-audit': {
    imageAlt: '返品の矢印を付けた荷物と照合済みの請求書',
    work: 'workflow-report-system',
    connection: '照合後の確認や承認もまとめたい方へ。請求の入力から承認、PDFの確認までをブラウザで進められるようにした例です。',
  },
  'order-converter': {
    imageAlt: '1箱に6個入った商品と、別に並べたバラの2個',
    work: 'ec-api-integration',
    connection: '品番変換の後に別のシステムへ転記している方へ。商品データを連携先の形式に変えて登録し、エラーを記録した例です。',
  },
  'bakery-plan': {
    imageAlt: '仕込み用の小麦粉とキッチンスケール、パン、発注表',
    work: 'inventory-product-tool',
    connection: '発注前の在庫確認をまとめたい方へ。商品の情報と在庫を同じ画面で見ながら、Excelでもまとめて更新できるようにした例です。',
  },
  'stay-cleaning': {
    imageAlt: '客室の鍵と清掃用のタオル、予定表とホテルのベル',
    work: 'construction-site-operations',
    connection: '予約変更を指示書に転記する手間を減らしたい方へ。建設現場で、予定表の変更を日々の帳票に反映した例です。',
  },
} satisfies Record<PublishedTool, Presentation>;

export function toolPresentation(slug: string) {
  if (!Object.hasOwn(presentations, slug)) return null;
  return {
    ...presentations[slug as PublishedTool],
    cover: '/images/tools/' + slug + '.jpg',
    thumbnail: '/images/tools/' + slug + '.webp',
  };
}
