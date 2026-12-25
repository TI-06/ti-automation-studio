import {it,expect,vi} from 'vitest';
import {inspectCsv} from '../src/lib/checks/csv';
import {inspectExcel} from '../src/lib/checks/excel';
import {ZipWriter,Uint8ArrayWriter,TextReader} from '@zip.js/zip.js';
import {record} from '../src/pages/api/tool-event';
import {tools} from '../src/lib/tool-events';
import {parseToolSource} from '../src/data/tool-conversion';

const csv=(s:string)=>inspectCsv(new TextEncoder().encode(s));
it('引用符で囲まれた改行・カンマ・二重引用符を数えず物理行を表示する',()=>{
 const r=csv('ID,商品\r\n1,"A,\r\n""B"""\r\n2,A,B\r\n');
 expect(r.details).toHaveLength(1);
 expect(r.details[0]).toContain('4行目');
 expect(r.stats).toContain('データ 2件');
});
it.each([['A,A\n1,2','同じ見出し'],['A,\n1,2','空の見出し'],['A,B\n1,"a','閉じていません'],['A,B\n"1"2,3','余分な文字'],['A,B\n1,2"','途中に引用符']])('CSV %s', (data,issue)=>{
 expect(csv(data).details.join()).toContain(issue);
});
it('空CSVと不正なブックを拒否',async()=>{
 expect(()=>csv('')).toThrow();
 await expect(inspectExcel(new Uint8Array(5),false)).rejects.toThrow();
});
it('Excelの式と書式、外部ブック登録と通常のハイパーリンクを区別',async()=>{
 const zip=new ZipWriter(new Uint8ArrayWriter(),{useWebWorkers:false});
 const files={
  '[Content_Types].xml':'<Types/>',
  'xl/workbook.xml':'<workbook><sheet name="原価" r:id="a"/><definedName name="外部">[1]在庫!A2</definedName></workbook>',
  'xl/_rels/workbook.xml.rels':'<Relationships><Relationship Id="a" Target="/xl/worksheets/sheet1.xml"/></Relationships>',
  'xl/worksheets/sheet1.xml':'<sheet><c r="A1"><f>[1]test!A1</f></c><c s="3"/><c r="A2"><f>"[1]test!A1"</f></c></sheet>',
  'xl/externalLinks/_rels/externalLink1.xml.rels':'<Relationships><Relationship TargetMode="External" Target="file:///private/test.xlsx"/></Relationships>',
  'xl/worksheets/_rels/sheet1.xml.rels':'<Relationships><Relationship Type="t/hyperlink" TargetMode="External" Target="https://example.org"/></Relationships>'
 };
 for(const [name,data] of Object.entries(files)) await zip.add(name,new TextReader(data));
 const bytes=await zip.close();
 const result=await inspectExcel(bytes,true);
 expect(result.stats.join()).toContain('ハイパーリンク 1件');
 expect(result.details.join()).toContain('原価!A1');
 expect(result.details.join()).toContain('定義名 外部');
 expect(result.details.join()).not.toMatch(/private|原価!A2/);
 expect((await inspectExcel(bytes,false)).stats).toEqual(expect.arrayContaining(['数式 2セル','書式のみ 1セル']));
});
it('同一オリジンの固定イベントだけを記録する',async()=>{
 const log=vi.spyOn(console,'log').mockImplementation(()=>{});
 const call=async (tool:string,action:string,origin='https://example.org',body?:string)=>(await record(new Request('https://example.org/api/tool-event',{method:'POST',headers:{origin,'X-Tool':tool,'X-Action':action},body}))).status;
 try{
   for(const tool of tools)expect(parseToolSource(tool)).toBe(tool);
   expect(await call('csv-check','sample')).toBe(204);
   expect(await call('secret.xlsx','sample')).toBe(400);
   expect(await call('csv-check','result','https://other.test')).toBe(403);
   expect(await call('csv-check','result',undefined,'sensitive')).toBe(400);
   expect(await call('csv-check','secret')).toBe(400);
   expect(log.mock.calls).toEqual([[{message:'tool_event_v1',tool:'csv-check',action:'sample'}]]);
 } finally {log.mockRestore();}
});
