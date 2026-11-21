interface WorkBase {
  slug: string;
  title: string;
  category: string;
  visual: string;
  visualAlt: string;
  visualCaption: string;
  summary: string;
  overview: string;
  problem: string;
  solution: string[];
  features: string[];
  impact: string[];
  suitableFor: string[];
  technologies: string[];
  featured: boolean;
}

export interface Work extends WorkBase {
  seoTitle: string;
  seoDescription: string;
}

const rawWorks: WorkBase[] = [
  {
    slug: 'workflow-report-system',
    title: '請求・経費精算Webシステム',
    category: '請求管理 / 経費精算 / 承認',
    visual: '/eyecatches/works-v2/workflow-report-system.webp',
    visualAlt: '請求一覧・経費精算・承認状況をまとめた管理画面の公開用イメージ',
    visualCaption: '開発内容をもとに制作した公開用の画像です。実際の操作画面や顧客情報は使用していません。',
    summary: '協力会社からの請求と社内の経費精算を、入力・承認・PDF確認までブラウザで扱えるようにした業務システム。',
    overview: '請求書と経費精算で入力方法や確認手順が分かれていたため、利用者ごとの権限、提出後の編集制御、承認・差戻し、PDF確認までを一つのWeb画面にまとめました。PCだけでなくスマートフォンからの入力も想定し、現場や利用者などの情報はマスタで管理しています。',
    problem: '請求や経費の内容確認、承認、PDF保管が複数の手順に分かれ、担当者ごとの確認状況も追いにくい状態でした。',
    solution: ['請求・経費精算をブラウザから入力できる画面を作成', '管理者・利用者ごとに表示と操作権限を切り替え', '提出、承認、差戻し、修正依頼の状態管理を実装', '入力内容からPDFを作成し、確認・保存できる流れを構築', '現場・利用者などの共通情報をマスタ管理'],
    features: ['請求・経費・交通費の入力と一覧確認', '提出後の編集制御とステータス管理', '複数段階の承認・差戻し', '帳票PDFの生成・確認', '添付資料を含めた書類管理', 'スマートフォン向け入力画面', '現場・利用者などのマスタ管理'],
    impact: ['入力から承認・PDF確認までの流れを一つの画面に集約', '誰の確認待ちかを一覧で追いやすく改善', '提出後の編集や差戻し時の扱いをルール化', 'PCとスマートフォンの両方から運用できる形に整理'],
    suitableFor: ['請求書や経費精算をメール・Excel・紙でやり取りしている', '提出後の承認状況や差戻しを一覧で管理したい', '入力内容から決まった様式のPDFを作成したい', '協力会社や社内担当者がスマートフォンから入力する業務がある'],
    technologies: ['Google Apps Script', 'Spreadsheet', 'HTML/CSS', 'JavaScript', 'PDF'],
    featured: true,
  },
  {
    slug: 'inventory-product-tool',
    title: '在庫・商品管理ツール',
    category: '在庫管理 / 商品データ管理',
    visual: '/eyecatches/works-v2/inventory-product-tool.webp',
    visualAlt: '商品画像の一覧と在庫確認、Excel一括編集を組み合わせた管理画面の公開用イメージ',
    visualCaption: '開発内容をもとに制作した公開用の画像です。実際の操作画面や顧客情報は使用していません。',
    summary: '商品画像と商品データを同じ管理画面で確認し、Excelでの一括編集も残した在庫・商品管理ツール。',
    overview: '商品画像、商品情報、Excelでの一括編集が別々になっていた管理業務を、Web画面を中心にまとめました。すべてを新しい操作へ置き換えるのではなく、慣れているExcel編集も残しながら、画像とデータの対応関係を見失いにくい構成にしています。',
    problem: '商品画像と管理データが別々に存在し、更新や確認のたびに複数のファイルを行き来する必要がありました。',
    solution: ['商品情報を一覧で確認できるWeb管理画面を設計', '画像アップロードと商品データを関連付け', 'Excelのダウンロード・アップロードによる一括編集に対応', '大量データでも迷いにくい操作導線を整理'],
    features: ['商品画像と商品情報を同じ一覧で表示', '画像アップロードと管理データの紐付け', '一覧データのExcelダウンロード・再取込', '複数商品の選択・削除など管理操作を集約'],
    impact: ['画像と商品データを一つの画面から確認可能', 'Excelを利用した既存運用を残しつつ作業を効率化', '将来の外部サービス連携を見据えた構成へ整理'],
    suitableFor: ['商品画像とExcelの商品台帳が別々で確認しづらい', 'Webで一覧確認しつつ、大量編集はExcelで続けたい', '将来的にECサイトや外部サービスとの連携も考えている'],
    technologies: ['Web App', 'Google Apps Script', 'Spreadsheet', 'Drive', 'Excel'],
    featured: true,
  },
  {
    slug: 'ec-api-integration',
    title: 'EC商品登録・API連携',
    category: 'EC連携 / API自動化',
    visual: '/eyecatches/works-v2/ec-api-integration.webp',
    visualAlt: '商品データの変換からAPI登録と結果確認までを示した画面構成イメージ',
    visualCaption: '開発内容をもとに制作した公開用の画像です。実際の操作画面や顧客情報は使用していません。',
    summary: 'OAuth認証、商品データの変換、API登録、エラー記録までをまとめたEC商品登録の自動化。',
    overview: '管理している商品データを外部ECサービスへ繰り返し登録する作業について、認証・データ変換・送信・結果確認までをAPI連携の流れとして整理しました。成功時だけでなく失敗時にも原因を追いやすくし、再処理しやすいことを重視しています。',
    problem: '商品データを複数サービスへ手動登録する必要があり、件数が増えるほど作業時間と入力ミスが増える状態でした。',
    solution: ['OAuthを含むAPI認証フローを構築', '管理データをAPI送信用データへ変換', '登録結果とエラー内容を確認できる仕組みを実装', '将来的な一括処理を考慮して処理を分離'],
    features: ['API利用に必要な認証・トークン処理', '管理データから送信用JSONへの変換', '登録・更新APIの実行と結果記録', '失敗データの確認と再処理をしやすいログ管理'],
    impact: ['繰り返しの登録作業を自動化できる基盤を構築', '登録エラーの確認と再処理を行いやすく改善', 'データ管理と外部サービス連携の責務を整理'],
    suitableFor: ['同じ商品情報を複数サービスへ繰り返し登録している', '外部APIを使いたいが認証やエラー処理まで含めて任せたい', '一括登録だけでなく、登録後の結果や失敗理由も管理したい'],
    technologies: ['REST API', 'OAuth', 'Google Apps Script', 'JSON'],
    featured: true,
  },
  {
    slug: 'excel-business-application',
    title: 'Excel業務アプリケーション',
    category: 'Excel改善 / 業務アプリ化',
    visual: '/eyecatches/works-v2/excel-business-application.webp',
    visualAlt: 'Excelの入力表と自動転記、帳票作成の流れを再現した画面イメージ',
    visualCaption: '開発内容をもとに制作した公開用の画像です。実際の操作画面や顧客情報は使用していません。',
    summary: '複雑なExcelの計算ロジックは残し、日常操作を入力画面とボタンにまとめた業務アプリ。',
    overview: '長く使われてきたExcelには重要な計算ロジックやデータが残っている一方、シート構成や操作手順が複雑になると担当者以外が扱いづらくなります。既存資産を活かしながら、必要な操作だけを画面やボタンへまとめ、日常業務として扱いやすい形へ整理しました。',
    problem: '多数のシート、関数、手順を理解していないと操作できず、担当者ごとの作業品質に差が出やすい状態でした。',
    solution: ['業務フローに合わせた入力・編集画面を設計', '既存Excelの計算ロジックとデータを活用', '更新・再計算・出力処理をボタン操作へ集約', '操作ミスを防ぐ入力チェックを追加'],
    features: ['入力・編集に必要な項目だけを整理した操作画面', '既存計算式を利用した自動再計算', 'データの移動・コピー・削除など定型操作の自動化', 'Excel・帳票への出力処理をまとめて実行'],
    impact: ['Excelの内部構造を意識せず業務を実行可能', '操作手順の属人化を軽減', '既存資産を捨てずに段階的な改善が可能'],
    suitableFor: ['担当者しか触れない複雑なExcelを使い続けている', '既存の計算ロジックは残したまま操作だけ簡単にしたい', 'VBAやExcelファイルを全面刷新せず段階的に改善したい'],
    technologies: ['Excel', 'VBA', 'Python', 'Web'],
    featured: false,
  },
  {
    slug: 'pdf-document-automation',
    title: 'PDF・帳票自動生成',
    category: '帳票作成 / PDF自動化',
    visual: '/eyecatches/works-v2/pdf-document-automation.webp',
    visualAlt: '請求書PDFの印刷プレビューと帳票作成手順を示した画面イメージ',
    visualCaption: '開発内容をもとに制作した公開用の画像です。実際の操作画面や顧客情報は使用していません。',
    summary: '入力済みデータから決まった様式のPDFを作り、ファイル名付与と保存まで自動化。',
    overview: '日々入力している情報を別の帳票へ何度も転記していた業務について、元データから必要な項目を組み立て、印刷レイアウトを整えたPDFまで自動生成する流れに変更しました。作成だけでなく、ファイル名や保存先も一定のルールに揃えられる構成にしています。',
    problem: '同じ内容を複数箇所へ転記しながら帳票を作成しており、作成時間と確認工数が積み重なっていました。',
    solution: ['マスタと入力データから帳票内容を自動構成', '複数ページ・印刷レイアウトを自動調整', 'PDF保存とファイル命名を自動化', '再出力しやすいデータ構造へ整理'],
    features: ['入力済みデータから帳票項目を自動編集', 'ページ数や行数に応じた印刷レイアウト調整', 'PDF生成・ファイル名付与・保存を一括実行', '修正後も同じデータから再出力できる管理方式'],
    impact: ['帳票作成の繰り返し作業を削減', '記載内容のばらつきを抑制', '保存ルールを統一し、後から探しやすく改善'],
    suitableFor: ['毎日・毎週同じ形式の帳票を手作業で作っている', 'ExcelやスプレッドシートのデータからPDFを作りたい', '帳票の保存名や保存場所まで含めて運用を揃えたい'],
    technologies: ['Google Apps Script', 'Spreadsheet', 'PDF', 'Excel'],
    featured: false,
  },
  {
    slug: 'bulk-data-processing',
    title: '業務用データ変換・一括処理',
    category: 'データ処理 / Python自動化',
    visual: '/eyecatches/works-v2/bulk-data-processing.webp',
    visualAlt: 'CSV取込前の列名確認とデータ変換、検証結果を示した画面イメージ',
    visualCaption: '開発内容をもとに制作した公開用の画像です。実際の操作画面や顧客情報は使用していません。',
    summary: 'CSV・Excelを一括で検証・変換し、エラー行だけを確認できるようにしたデータ処理ツール。',
    overview: '大量のCSVやExcelを人手で整形し、入力ミスを探してから別形式へ変換する定型作業を、自動検証と一括変換の処理へ置き換えました。正常データと確認が必要なデータを分けることで、すべてを目視するのではなく、必要な箇所へ確認作業を集中できるようにしています。',
    problem: '大量のデータを人手で整形・確認しており、データ量が増えると処理時間と見落としのリスクが高まっていました。',
    solution: ['入力データの形式チェックを自動化', '業務ルールに沿った変換・集計処理を実装', 'エラー行を分離して再確認できる形に整理', '再利用しやすい一括処理フローを構築'],
    features: ['CSV・Excelの列構成や必須値を自動チェック', '業務ルールに応じた文字列・数値・コード変換', '大量データの集計・結合・一括出力', '不備のある行だけを抽出した確認用データ作成'],
    impact: ['定型的なデータ整形時間を削減', '入力不備を処理前に検出', '件数増加に対応しやすい処理へ移行'],
    suitableFor: ['毎回同じルールでCSVやExcelを整形している', 'データ件数が増えて目視確認が現実的でなくなっている', 'エラーだけ確認できるようにして定型作業を短縮したい'],
    technologies: ['Python', 'Excel', 'CSV', 'Database'],
    featured: false,
  },
  {
    slug: 'learner-progress-management',
    title: '受講者リスト・進捗管理システム',
    category: '受講者管理 / 進捗 / 拠点運用',
    visual: '/eyecatches/works-v2/learner-progress-management.webp',
    visualAlt: '講習日程と受講者一覧、申込状況をまとめた管理画面イメージ',
    visualCaption: '開発内容をもとに制作した公開用の画像です。実際の操作画面や顧客情報は使用していません。',
    summary: '受講者情報、受講日、進捗、講師用一覧、残席などを拠点ごとの運用に合わせて整理した管理システム。',
    overview: '受講者情報を複数のシートや担当者ごとの管理へ分散させず、申込から受講、進捗確認までを扱いやすい形に整理しました。講師が見る一覧は拠点別・受講日順とし、残席や進捗など運用上よく確認する情報を迷わず追える構成にしています。',
    problem: '受講者情報、受講日、残席、進捗などの更新箇所が分かれ、担当者ごとに確認方法が異なりやすい状態でした。',
    solution: ['受講者データを一元管理する構成へ整理', '講師用一覧を拠点別・受講日順で生成', '申込時の残席減算と手動調整を両立', '差分取込と前回値の保持で更新内容を確認しやすく設計', '設定シートを中心に運用先や各種条件を変更できる構成に整理'],
    features: ['受講者一覧・検索', '拠点別の講師用一覧', '受講日・進捗の管理', '残席の自動減算と手動調整', '旧データからの差分取込', '設定・進捗確認画面'],
    impact: ['受講者情報と進捗の確認先を整理', '講師が必要な情報を拠点単位で確認しやすく改善', '残席や差分更新など手作業で起きやすいミスを軽減', '既存データを活かしながら段階的に新運用へ移行可能にした'],
    suitableFor: ['受講者や会員情報を複数のExcel・スプレッドシートで管理している', '講師や担当者ごとに必要な一覧を分けたい', '残席・進捗・日程を同じデータから管理したい', '既存台帳を残しながら新しい管理方式へ移行したい'],
    technologies: ['Google Apps Script', 'Spreadsheet', 'HTML/CSS', 'JavaScript'],
    featured: true,
  },
  {
    slug: 'construction-site-operations',
    title: '建設現場向け 工程・安全帳票管理システム',
    category: '建設業務DX / 工程管理・帳票自動化',
    visual: '/eyecatches/works-v2/construction-site-operations.webp',
    visualAlt: '工事工程・KY危険予知・新規入場者の提出状況をまとめた管理画面イメージ',
    visualCaption: '開発内容をもとに制作した公開用の画像です。実際の操作画面や顧客情報は使用していません。',
    summary: '工程表に入力した内容を安全日誌などの帳票へ引き継ぎ、PDF作成・保存までつないだ建設業向けWebシステム。',
    overview: '工程表と安全関連帳票で同じ作業内容や担当者情報を何度も入力していたため、工程管理を起点にデータを使い回せるようにしました。ブラウザで工程を入力・確認し、その内容から日々の帳票を作成してPDF保存まで行います。既存のスプレッドシート運用を活かしながら、PCとスマートフォンの両方で使える画面にしています。',
    problem: '工程表と日々の安全関連帳票が別々に管理され、同じ作業内容や担当情報を繰り返し転記する必要がありました。現場や担当者ごとに確認手順も増えやすく、帳票作成と情報確認の負担が積み重なる状態でした。',
    solution: ['ブラウザから工程を登録・確認できる管理画面を構築', '工程データをもとに日次帳票へ必要情報を自動反映', '担当者・協力会社など共通情報をマスタとして整理', '工程内容や条件に応じて帳票項目を自動判定するルールを実装', 'PDF生成とクラウド保存までを一連の処理として自動化', 'PCとスマートフォンの双方で確認しやすい操作導線を設計'],
    features: ['工程の登録・編集・一覧管理', '複数工程への情報一括反映', '担当者・協力会社などマスタ情報との連携', '工程情報を利用した日次安全帳票の自動作成', '条件に応じた確認項目・指示内容の自動反映', '複数帳票のPDF一括生成', '生成帳票のクラウドストレージ保存', 'PC・スマートフォン対応のWeb画面'],
    impact: ['工程情報から帳票への繰り返し転記を削減', '一度入力した情報を複数の管理・帳票業務で再利用可能に整理', '帳票作成手順の属人化を軽減し、確認ポイントを統一', '現場ごとの進捗や入力内容を確認しやすい運用へ改善', '条件判定や帳票追加を拡張しやすいデータ構造へ整理'],
    suitableFor: ['建設現場のExcel中心の工程管理をWeb化したい', '工程表と安全書類・日報などを連動させたい', '毎日作成する定型帳票への転記を減らしたい', '複数の現場や担当者で同じ運用ルールを使いたい', '既存のExcelやスプレッドシートを活かしながら段階的にDXしたい'],
    technologies: ['Google Apps Script', 'Spreadsheet', 'HTML/CSS', 'JavaScript', 'PDF', 'Cloud Storage'],
    featured: true,
  },
];

const workSeo: Record<string, Pick<Work, 'seoTitle' | 'seoDescription'>> = {
  'workflow-report-system': {
    seoTitle: '請求・経費精算・承認をまとめたGAS業務システム開発事例',
    seoDescription: '請求と経費精算の入力、承認・差戻し、PDF確認、マスタ管理をGoogle Apps ScriptのWeb画面へまとめた開発事例です。',
  },
  'inventory-product-tool': {
    seoTitle: '在庫・商品管理をWeb化しExcel一括編集も残した開発事例',
    seoDescription: '商品画像、商品情報、Excel入出力を一つのWeb管理画面へまとめ、既存の一括編集運用も活かした在庫・商品管理ツールの開発事例です。',
  },
  'ec-api-integration': {
    seoTitle: 'EC商品登録をAPI連携で自動化したシステム開発事例',
    seoDescription: '外部ECサービスのOAuth認証、商品データ変換、API登録、エラー記録・再処理までを一連の仕組みにしたAPI連携開発事例です。',
  },
  'excel-business-application': {
    seoTitle: '複雑なExcel・VBA業務を操作しやすくした業務アプリ開発事例',
    seoDescription: '既存Excelの計算ロジックを活かしながら、入力・再計算・出力などの複雑な操作を専用画面とボタンへ整理した業務改善事例です。',
  },
  'pdf-document-automation': {
    seoTitle: 'Excel・スプレッドシートからPDF帳票を自動生成した開発事例',
    seoDescription: '入力済みデータから帳票内容を組み立て、印刷レイアウト調整、PDF生成、ファイル名付与、保存までを自動化した開発事例です。',
  },
  'bulk-data-processing': {
    seoTitle: 'CSV・Excel大量データの検証・変換をPythonで自動化した事例',
    seoDescription: '大量のCSV・Excelを自動検証し、業務ルールに沿って一括変換・集計し、確認が必要なエラー行だけを分離するデータ処理事例です。',
  },
  'learner-progress-management': {
    seoTitle: '受講者リスト・進捗・残席管理をGASで整理した開発事例',
    seoDescription: '受講者情報、受講日、進捗、講師用一覧、残席管理、差分取込をGoogle Apps Scriptとスプレッドシートで整理した管理システムの開発事例です。',
  },
  'construction-site-operations': {
    seoTitle: '建設現場の工程管理・安全帳票をGASで自動化した開発事例',
    seoDescription: '工程管理を起点に担当者・協力会社情報を連携し、安全関連帳票の自動作成、PDF生成、クラウド保存までをWeb化した建設業務DX事例です。',
  },
};

export const works: Work[] = rawWorks.map((work) => ({ ...work, ...workSeo[work.slug] }));
