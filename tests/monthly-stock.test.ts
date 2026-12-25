import {it,expect} from 'vitest';
import {compareStock} from '../src/lib/monthly-stock';

it('片月のみ・明示ゼロ・先頭ゼロ・並び替えを区別',()=>{
  const result=compareStock('01\t6\r\n1\t3\nC,4','C,4\n01,6\nD,0');
  expect([result.prev,result.now]).toEqual([13,10]);
  expect(result.rows.map(x=>[x.status,x.diff])).toEqual([['同じ',0],['今月の行なし',-3],['同じ',0],['先月の行なし',0]]);
  expect(compareStock('A,1','A,0').rows[0].status).toBe('数量変更');
});
it.each(['','A,1\nA,2','A,1,000','A,','A,-1','A,0.5','A,9007199254740992',Array.from({length:1001},(_,i)=>i+',1').join('\n')])('不正な在庫表を拒否 %#',input=>{
  expect(()=>compareStock(input,'A,0')).toThrow();
});
