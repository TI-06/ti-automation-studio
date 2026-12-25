import {inspectCsv} from '../lib/checks/csv';
import {inspectExcel} from '../lib/checks/excel';
import {ZipWriter,Uint8ArrayWriter,TextReader} from '@zip.js/zip.js';

async function example() {
  const zip=new ZipWriter(new Uint8ArrayWriter(),{useWebWorkers:false,level:0});
  const data:Record<string,string>={
    '[Content_Types].xml':'<Types/>',
    'xl/workbook.xml':'<workbook><sheet name="売上" r:id="r1"/></workbook>',
    'xl/_rels/workbook.xml.rels':'<Relationships><Relationship Id="r1" Target="worksheets/sheet1.xml"/></Relationships>',
    'xl/worksheets/sheet1.xml':'<worksheet><sheetData><row><c r="C2"><f>[1]価格!A2</f></c><c r="D2"><f>C2*2</f></c></row>'+Array.from({length:1200},(_,i)=>'<row><c r="A'+(i+3)+'" s="2"/></row>').join('')+'</sheetData></worksheet>',
    'xl/externalLinks/_rels/externalLink1.xml.rels':'<Relationships><Relationship TargetMode="External" Target="sample/価格表.xlsx"/></Relationships>'
  };
  for(const [path,content] of Object.entries(data)) await zip.add(path,new TextReader(content));
  return zip.close();
}

self.onmessage = async ({data})=>{
  try {
    const csv = data.mode==='csv-check';
    const bytes = data.file ? new Uint8Array(await data.file.arrayBuffer()) :
      csv ? new TextEncoder().encode('商品,価格,数量\nA,100,2\nB,1,200,3\nC,"300,000",1') : await example();
    self.postMessage({report: csv ? inspectCsv(bytes) : await inspectExcel(bytes,data.mode==='excel-links')});
  } catch(e) {
    self.postMessage({error:e instanceof Error && /^[ぁ-んァ-ン一-龥]|^(Excel|20MB|CSVは|1行)/.test(e.message)
      ? e.message : 'ファイルを読み取れませんでした。形式やパスワード保護の有無を確認してください。'});
  }
};
