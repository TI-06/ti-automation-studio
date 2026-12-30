import { checks } from './file-checks';
export type ToolSource =
  | keyof typeof checks
  | 'crew-plan'
  | 'freight-audit'
  | 'delivery-audit'
  | 'order-converter'
  | 'bakery-plan'
  | 'stay-cleaning'
  | 'schedule-demo'
  | 'monthly-stock'
  | 'excel-diff'
  | 'data-cleaner'
  | 'dashboard-builder'
  | 'automation-diagnosis';

export interface ToolConversionConfig {
  source: ToolSource;
  contextLabel: string;
  category: string;
  resultTitle: string;
  resultDescription: string;
  serviceHref: string;
  serviceLabel: string;
  contactLabel: string;
}

export const TOOL_CONVERSION_CONFIG: Record<ToolSource, ToolConversionConfig> = {
  ...Object.fromEntries(Object.entries(checks).map(([source,item])=>[source,{
    source, contextLabel:item.short+'からのご相談',
    category:source==='csv-check'?'Python・データ処理':'Excel・スプレッドシート自動化',
    resultTitle:item.cta,resultDescription:item.intro,serviceHref:item.service,
    serviceLabel:'対応サービスを見る', contactLabel:item.cta,
  }])) as Record<keyof typeof checks,ToolConversionConfig>,
  'crew-plan': {
    source:'crew-plan',contextLabel:'現場の応援人数についてのご相談',category:'Excel・スプレッドシート自動化',
    resultTitle:'現場の応援人数を自社の帳票に合わせる',resultDescription:'現在の入力表や提出先の指定書式に合わせた変更をご相談いただけます。',
    serviceHref:'/services/excel-automation/',serviceLabel:'対応サービスを見る',contactLabel:'帳票について相談する',
  },
  'freight-audit': {
    source:'freight-audit',contextLabel:'運賃請求の照合についてのご相談',category:'Excel・スプレッドシート自動化',
    resultTitle:'毎月の運賃チェックを自動化する',resultDescription:'運送会社ごとに異なる明細の取り込みや、契約運賃表からの予定額計算をご相談いただけます。送り状番号や明細の添付は不要です。',
    serviceHref:'/services/excel-automation/',serviceLabel:'対応サービスを見る',contactLabel:'運賃照合について相談する',
  },
  'delivery-audit': {
    source:'delivery-audit',contextLabel:'分納と請求の照合についてのご相談',category:'Excel・スプレッドシート自動化',
    resultTitle:'分納と請求の照合を自社の帳票に合わせる',resultDescription:'現在の入力表や提出先の指定書式に合わせた変更をご相談いただけます。',
    serviceHref:'/services/excel-automation/',serviceLabel:'対応サービスを見る',contactLabel:'帳票について相談する',
  },
  'order-converter': {
    source:'order-converter',contextLabel:'注文CSVの変換についてのご相談',category:'Excel・スプレッドシート自動化',
    resultTitle:'注文CSVの変換を自社の帳票に合わせる',resultDescription:'現在の入力表や提出先の指定書式に合わせた変更をご相談いただけます。',
    serviceHref:'/services/excel-automation/',serviceLabel:'対応サービスを見る',contactLabel:'帳票について相談する',
  },
  'bakery-plan': {
    source:'bakery-plan',contextLabel:'仕込みと発注についてのご相談',category:'Excel・スプレッドシート自動化',
    resultTitle:'仕込みと発注を自社の帳票に合わせる',resultDescription:'現在の入力表や提出先の指定書式に合わせた変更をご相談いただけます。',
    serviceHref:'/services/excel-automation/',serviceLabel:'対応サービスを見る',contactLabel:'帳票について相談する',
  },
  'stay-cleaning': {
    source:'stay-cleaning',contextLabel:'予約変更と清掃についてのご相談',category:'Excel・スプレッドシート自動化',
    resultTitle:'予約変更と清掃を自社の帳票に合わせる',resultDescription:'現在の入力表や提出先の指定書式に合わせた変更をご相談いただけます。',
    serviceHref:'/services/excel-automation/',serviceLabel:'対応サービスを見る',contactLabel:'帳票について相談する',
  },
  'schedule-demo': {
    source:'schedule-demo',contextLabel:'工程管理デモからのご相談',category:'Webシステム・管理画面',
    resultTitle:'工程管理を相談する',resultDescription:'予定と担当者の管理を相談できます。',
    serviceHref:'/services',serviceLabel:'対応サービスを見る',contactLabel:'工程管理を相談する',
  },
  'monthly-stock': {
    source: 'monthly-stock',
    contextLabel: '在庫の前月差チェックからのご相談',
    category: 'Excel・スプレッドシート自動化',
    resultTitle: '毎月の棚卸し比較を自動化したい方へ',
    resultDescription: '倉庫別の集計や、今月の記録がない商品の確認表を作成できます。',
    serviceHref: '/services/excel-automation/',
    serviceLabel: 'Excel自動化を見る',
    contactLabel: '棚卸し比較を相談する',
  },
  'excel-diff': {
    source: 'excel-diff',
    contextLabel: 'Excel差分比較ツールからのご相談',
    category: 'Excel・スプレッドシート自動化',
    resultTitle: '毎回この比較作業をしていますか？',
    resultDescription: '複数ファイルの一括比較、定期実行、差分結果の自動保存や通知まで専用化できます。',
    serviceHref: '/services/excel-automation/',
    serviceLabel: 'Excel自動化を見る',
    contactLabel: 'この比較作業を相談する',
  },
  'data-cleaner': {
    source: 'data-cleaner',
    contextLabel: 'CSV・Excelデータ整理ツールからのご相談',
    category: 'Python・データ処理',
    resultTitle: '毎回同じデータ整理をしていますか？',
    resultDescription: '定期CSVの整形、重複除去、複数ファイル統合、別システム用フォーマット変換を一括処理できます。',
    serviceHref: '/services/python-data-processing/',
    serviceLabel: 'データ処理自動化を見る',
    contactLabel: 'このデータ整理を相談する',
  },
  'dashboard-builder': {
    source: 'dashboard-builder',
    contextLabel: 'Excel・CSVダッシュボード作成ツールからのご相談',
    category: 'Excel・スプレッドシート自動化',
    resultTitle: '毎月この集計・グラフ更新をしていますか？',
    resultDescription: 'ファイルを置くだけで更新する仕組みや、複数人で共有する常設ダッシュボードへ発展できます。',
    serviceHref: '/services/excel-automation/',
    serviceLabel: 'Excel自動化を見る',
    contactLabel: 'この集計業務を相談する',
  },
  'automation-diagnosis': {
    source: 'automation-diagnosis',
    contextLabel: '業務自動化診断ツールからのご相談',
    category: 'その他・まだ分からない',
    resultTitle: '診断した業務を、実際の改善設計まで整理できます。',
    resultDescription: '全自動にする部分と、人の判断を残す部分を分けて、既存環境に合う構成を検討できます。',
    serviceHref: '/services',
    serviceLabel: '業務自動化サービスを見る',
    contactLabel: '診断した業務を相談する',
  },
};

export function parseToolSource(value: string | null | undefined): ToolSource | null {
  if (!value) return null;
  return Object.prototype.hasOwnProperty.call(TOOL_CONVERSION_CONFIG, value)
    ? value as ToolSource
    : null;
}

export function toolContactHref(source: ToolSource): string {
  return `/contact?source=${source}`;
}

/** 既存の問い合わせ送信元欄を利用。任意の入力文字列は保存しない。 */
export function contactSource(value: unknown): string {
  const context = typeof value === 'string' ? contactContext(value) : null;
  if (!context) return 'ti-automation-studio';
  return 'ti-automation-studio:' + (context.isTool ? 'tool:' : 'page:') + context.source;
}

// Only fixed public slugs can become a contact source. Keep non-tools out of usage counts.
const pageSources = {
  'price-check': ['開発料金のかんたん診断からのご相談', 'その他・まだ分からない', '今の作業をどこまで自動化できるか、かかる費用とあわせて相談したいです。'],
  'construction': ['週間工程表・作業員配置表', 'Excel・スプレッドシート自動化', '現場ごとに作った工程表を、毎週ひとつの配置表に転記しています。同じ人が重なると分かるようにしたいです。'],
  'sales': ['分納・返品と請求の照合表', 'Excel・スプレッドシート自動化', '分納や返品のたびに請求書と出荷表を見比べています。数量が合わない注文だけを一覧にしたいです。'],
  'logistics': ['箱数・バラ数の出荷表', 'Excel・スプレッドシート自動化', '商品によって箱の入数が違い、出荷前に電卓で計算しています。注文表から箱数と端数を出したいです。'],
  'bakery': ['仕込み前の材料発注表', 'Excel・スプレッドシート自動化', '毎朝、製造数から材料を手計算しています。複数の商品に使う材料をまとめて発注したいです。'],
  'hospitality': ['客室清掃指示書', 'Excel・スプレッドシート自動化', '延泊のたびに清掃表を作り直しています。変更した部屋が分かる指示書を印刷したいです。'],
  'vba-repair': ['Excelマクロ・VBAの修正', '既存ツールの改修', '先月まで動いていた月次集計マクロが、CSVを取り込むときに止まります。今の帳票を残したまま直せますか。'],
  'gas-repair': ['GASの修正', 'GAS・Google Workspace', '手動で実行すると届くメールが、朝の自動実行では届きません。原因を調べてほしいです。'],
} as const;
type PageSource = keyof typeof pageSources;
const toolExamples: Record<ToolSource,string> = {
  'excel-health': '月次の集計ブックが開くまでに時間がかかります。今の計算結果を変えずに軽くしたいです。',
  'excel-links': '今年の台帳を開くと去年のファイルの更新を求められます。必要な参照だけ残したいです。',
  'csv-check': '毎月受け取るCSVが途中で取込エラーになります。取込前に問題のある行を確認したいです。',
  'excel-diff': '毎週届く価格表の並び順が変わります。商品コードを基準に単価の変更だけを抽出したいです。',
  'data-cleaner': '複数の名簿をまとめると、会社名の表記が違う同じ取引先が残ります。重複候補を一覧にしたいです。',
  'dashboard-builder': '月末に店舗ごとの売上表を集めています。ファイルを入れ替えるだけでグラフを更新したいです。',
  'automation-diagnosis': '毎日、受注メールの内容をExcelに転記しています。どこまで自動化できるか相談したいです。',
  'schedule-demo': '予定変更を電話で伝えています。各現場の担当者がスマホから最新の予定を確認できるようにしたいです。',
  'monthly-stock': '月末の棚卸しで倉庫別の在庫を照合しています。前月から消えた商品も確認したいです。',
  'crew-plan': '複数現場の配置を電話で調整しています。午前と午後に分けて応援が必要な人数を共有したいです。',
  'freight-audit': '毎月、運送会社の請求明細を出荷台帳と照合しています。契約運賃と違う行だけをExcelにまとめたいです。',
  'delivery-audit': '受注、出荷、請求がそれぞれ別のCSVです。毎月の締め日に返品や赤伝も含めて照合したいです。',
  'order-converter': '取引先ごとに品番と注文書の書式が違います。自社の注文表から指定のCSVを作りたいです。',
  'bakery-plan': '仕込み時刻までに使える在庫が分かりません。入荷予定と製造予定から発注数を計算したいです。',
  'stay-cleaning': '予約変更のたびに清掃指示を見直しています。変更のあった部屋だけを抽出したいです。',
};
export function contactContext(value: string | null) {
  const tool = parseToolSource(value);
  if (tool) return { source:tool, ...pickToolContext(tool), example:toolExamples[tool], isTool:true };
  if (!value || !Object.hasOwn(pageSources,value)) return null;
  const [contextLabel,category,example] = pageSources[value as PageSource];
  return {source:value,contextLabel,category,example,isTool:false};
}
function pickToolContext(tool:ToolSource) {
  const { contextLabel, category } = TOOL_CONVERSION_CONFIG[tool];
  return {contextLabel, category};
}
