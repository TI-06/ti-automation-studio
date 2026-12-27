import { checks } from './file-checks';
export type ToolSource =
  | keyof typeof checks
  | 'crew-plan'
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
  const source = typeof value === 'string' ? parseToolSource(value) : null;
  return source ? 'ti-automation-studio:tool:' + source : 'ti-automation-studio';
}
