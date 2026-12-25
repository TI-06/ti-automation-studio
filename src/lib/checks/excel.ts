import { ZipReader, Uint8ArrayReader, type FileEntry } from '@zip.js/zip.js';
import { SaxesParser } from 'saxes';

export interface Report { title: string; stats: string[]; details: string[]; advice: string }
const MB = 1024 * 1024;
const limit = '展開後のデータが大きすぎます。シートを分けたコピーでお試しください。';
const local = (name:string) => name.split(':').pop()!;
const mb = (n:number) => n < MB ? (n / 1024).toFixed(1) + ' KB' : (n / MB).toFixed(2) + ' MB';

export async function inspectExcel(bytes:Uint8Array, links:boolean):Promise<Report> {
  if (bytes.length > 20 * MB) throw Error('20MB以下のファイルを選んでください。');
  const zip = new ZipReader(new Uint8ArrayReader(bytes), {useWebWorkers:false});
  try {
    const files = new Map<string,FileEntry>();
    let total = 0, media = 0, entries = 0;
    for await (const e of zip.getEntriesGenerator()) {
      if (++entries > 4000 || e.encrypted) throw Error('暗号化されたファイル、または内部ファイルが4,000件を超えるブックは対象外です。');
      if (e.directory) continue;
      const name = e.filename;
      if (files.has(name)) throw Error('ブックの内部に重複したファイルがあります。');
      total += e.uncompressedSize;
      if (total > 120 * MB) throw Error(limit);
      if (name.startsWith('xl/media/')) media += e.uncompressedSize;
      files.set(name,e);
    }
    if (!files.has('xl/workbook.xml') || !files.has('[Content_Types].xml')) throw Error('Excelブックを読み取れません。');
    const names = new Map<string,string>(), sheets = new Map<string,string>();
    const details:string[] = [];
    let formulas = 0, styled = 0, sheetCount = 0, refs = 0, targets = 0, hyperlinks = 0, decoded = 0;
    const add = (message:string) => { if (details.length < 30) details.push(message); };
    const paths = ['xl/workbook.xml','xl/_rels/workbook.xml.rels',
      ...[...files.keys()].filter(n=>/^xl\/worksheets\/[^/]+\.xml$/.test(n) ||
        (links && /^xl\/(externalLinks\/_rels|worksheets\/_rels)\/[^/]+\.rels$/.test(n)))];
    for (const path of paths) {
      const entry = files.get(path);
      if (!entry) continue;
      const isSheet = path.startsWith('xl/worksheets/') && path.endsWith('.xml');
      const sheet = sheets.get(path) ?? path.split('/').pop()!;
      let cell = '', hasValue = false, hasStyle = false, inCell = false;
      let count = 0, blanks = 0, formula = '', location = '', reading = false;
      const xml = new SaxesParser();
      xml.on('doctype',()=>{throw Error('このXML形式には対応していません。');});
      xml.on('opentag', tag=>{
        const name = local(tag.name), a = tag.attributes;
        if (name === 'sheet' && path === 'xl/workbook.xml') names.set(a['r:id'],a.name);
        if (name === 'Relationship') {
          if (path === 'xl/_rels/workbook.xml.rels' && names.has(a.Id))
            sheets.set(a.Target.startsWith('/') ? a.Target.slice(1) : 'xl/'+a.Target.replace(/^\.\//,''), names.get(a.Id)!);
          if (links && a.TargetMode === 'External') {
            if (path.startsWith('xl/externalLinks/')) {
              targets++;
              const leaf = (a.Target || '').split(/[?#]/)[0].split(/[\\/]/).pop() || '名称不明';
              add('外部参照先の登録　'+leaf.slice(0,120));
            } else if (a.Type?.endsWith('/hyperlink')) hyperlinks++;
          }
        }
        if (isSheet && name === 'c') {
          inCell = true; cell = a.r || '?'; hasValue = false; hasStyle = !!a.s && a.s !== '0';
        }
        if (inCell && ['f','v','is'].includes(name)) hasValue = true;
        if ((isSheet && name === 'f') || name === 'definedName') {
          if (name === 'f') count++;
          reading = true; formula = '';
          location = name === 'f' ? sheet+'!'+cell : '定義名 '+(a.name || '?');
        }
      });
      const append = (text:string) => { if (reading && links) formula += text; };
      xml.on('text',append); xml.on('cdata',append);
      xml.on('closetag',tag=>{
        const name = local(tag.name);
        if (name === 'c') {
          if (inCell && hasStyle && !hasValue) blanks++;
          inCell = false;
        }
        if (reading && (name === 'f' || name === 'definedName')) {
          reading = false;
          if (/\[(?:\d+|[^\[\]]{1,255}\.xls(?:x|m|b)?)\][^!\[\]\r\n]{0,100}!/i.test(formula.replace(/"(?:[^"]|"")*"/g,''))) {
            refs++; add('外部参照の候補　'+location.slice(0,150));
          }
        }
      });
      const decoder = new TextDecoder('utf-8',{fatal:true});
      await entry.getData(new WritableStream<Uint8Array>({
        write(chunk) {
          decoded += chunk.length;
          if (decoded > 120 * MB) throw Error(limit);
          xml.write(decoder.decode(chunk,{stream:true}));
        }
      }),{checkSignature:true,useWebWorkers:false});
      xml.write(decoder.decode()).close();
      if (isSheet) {
        sheetCount++; formulas += count; styled += blanks;
        if (!links) add(sheet+'　XML '+mb(entry.uncompressedSize)+' ／ 数式 '+count+' ／ 書式のみ '+blanks);
      }
    }
    if (!sheetCount) throw Error('対象となるワークシートがありません。');
    if (links) return {
      title: targets || refs ? '外部参照の候補があります' : '調べた範囲に外部ブック参照の候補はありません',
      stats:['外部参照先の登録 '+targets+'件','数式・定義名の候補 '+refs+'件','別集計のハイパーリンク '+hyperlinks+'件'],
      details,advice:'コピーで［データ］のブックのリンクと［数式］の名前の管理を確認してください。参照先への接続やリンク切れの判定は行いません。'
    };
    return {
      title:sheetCount+'シートの内訳',
      stats:['ファイル '+mb(bytes.length),'展開後の画像等 '+mb(media),'数式 '+formulas+'セル','書式のみ '+styled+'セル'],
      details,advice:[
        media ? '画像を圧縮する前後でコピーの容量を比べましょう。' : '',
        styled ? '書式だけのセルが多いシートでは、Ctrl＋Endで最終セルを確認します。入力用の書式は残してください。' : '',
        formulas ? '再計算時に遅い場合は、数式の多いシートで列全体への参照を確認します。' : '',
      ].filter(Boolean).join(' ') || '図形や外部接続、マクロの実行時間も確認してください。'
    };
  } finally { await zip.close(); }
}
