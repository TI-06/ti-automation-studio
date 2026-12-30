export const origins: Record<string,string> = {
 'hiromeba.com':'hiromeba','ideavalu.com':'ideavalu','mitsukarusite.jp':'mitsukaru','tsukurulog.com':'tsukurulog',
 'freesoft-100.com':'freesoft100','google.com':'google','google.co.jp':'google','bing.com':'bing',
 'yahoo.co.jp':'yahoo','note.com':'note','threads.net':'threads','threads.com':'threads','hatena.ne.jp':'hatena',
 'hatenablog.com':'hatena','qiita.com':'qiita','t.co':'x','x.com':'x','github.com':'github','coconala.com':'coconala'
};
export const channels = [...new Set(Object.values(origins)), 'other','direct'];
export const campaigns = [...Array.from({length:200},(_,i)=>'post'+(i+1)),'listing','article','social','unknown','tool_listing','crew01','health01'];
export function attribution(url:URL,ref:string) {
  const tag=url.searchParams.get('utm_source')?.toLowerCase();
  const source=tag && channels.includes(tag) ? tag : '';
  let host='',path='';
  try {const u=new URL(ref);host=u.hostname;path=u.pathname;} catch {}
  const root=Object.keys(origins).find(k=>host===k||host.endsWith('.'+k));
  const medium=url.searchParams.get('utm_content') || url.searchParams.get('utm_medium') || url.searchParams.get('utm_campaign') || '';
  const kind=campaigns.includes(medium)?medium:/^\/(stories|articles)\//.test(path)?'article':/^\/(apps|p)\//.test(path)?'listing':'unknown';
  return {source:source || (root?origins[root]:host&&host!==url.hostname?'other':'direct'),kind,
    external:!!source || (!!host&&host!==url.hostname)};
}
export const actions=['visit','view','sample','result','contact','form','out','accepted'] as const;
export type Step=typeof actions[number];
export const tools = ['excel-diff','data-cleaner','dashboard-builder','automation-diagnosis','monthly-stock','excel-health','csv-check','excel-links','schedule-demo','crew-plan','freight-audit','delivery-audit','order-converter','bakery-plan','stay-cleaning'] as const;
export type Tool = typeof tools[number];
export function isTool(value: string): value is Tool {
  return tools.some(tool => tool === value);
}
export const entries=['home','tools','stories','industries','contact','solutions','works','services','other'];
