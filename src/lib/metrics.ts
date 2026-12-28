import {actions,channels,campaigns,entries,isTool,type Step} from './journey';
interface Statement {
 bind(...v:(string|number)[]):Statement;
 run():Promise<unknown>;
 all():Promise<{results:unknown[]}>;
}
interface Database {prepare(sql:string):Statement}
async function database(){
 const {env}=await import('cloudflare:workers');
 return (env as unknown as {TI_METRICS:Database}).TI_METRICS;
}
async function ready<T>(work:(db:Database)=>Promise<T>){
 const db=await database();
 try{return await work(db)}catch(e){
  if(!String(e).includes('no such table'))throw e;
  await db.prepare('CREATE TABLE IF NOT EXISTS visits(day TEXT,sid TEXT,channel TEXT,kind TEXT,entry TEXT,tool TEXT,flags INTEGER,PRIMARY KEY(day,sid,tool)) WITHOUT ROWID').run();
  return work(db);
 }
}
function day(back=0){return new Date(Date.now()+32400000-back*86400000).toISOString().slice(0,10)}
export async function record(request:Request,action:Step){
 const h=request.headers,get=(s:string)=>h.get(s)||'';
 const id=get('X-Visit'),source=get('X-Channel'),kind=get('X-Content'),entry=get('X-Landing'),tool=get('X-Product');
 if(/HeadlessChrome|Googlebot|Bingbot|Lighthouse/i.test(get('User-Agent'))||get('Origin')!==new URL(request.url).origin||get('DNT')==='1'||get('Sec-GPC')==='1'||
 !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id)||
 !channels.includes(source)||!campaigns.includes(kind)||!entries.includes(entry)||
 !(isTool(tool)||tool==='none')||!actions.includes(action))return false;
 await ready(db=>db.prepare('INSERT INTO visits VALUES(?,?,?,?,?,?,?) ON CONFLICT(day,sid,tool) DO UPDATE SET flags=flags | excluded.flags WHERE (flags & excluded.flags)=0')
 .bind(day(),id,source,kind,entry,tool,1<<actions.indexOf(action)).run());
 return true;
}
export async function report(){
 const oldest=day(89);
 const sums=actions.slice(1).map((a,i)=>'SUM((flags >> '+(i+1)+') & 1) AS '+a+'_n').join(',');
 const sql=`WITH sessions AS (
 SELECT day,sid,channel,kind,entry,tool,flags FROM visits WHERE day>=?
 UNION ALL SELECT day,sid,channel,kind,entry,'all',${actions.map((_,i)=>'MAX(flags & '+(1<<i)+')').join('+')} FROM visits WHERE day>=? GROUP BY day,sid)
 SELECT day,channel,kind,entry,tool,count(*) AS visits,${sums} FROM sessions WHERE tool!='none'
 GROUP BY day,channel,kind,entry,tool ORDER BY 1,2,3,4,5`;
 return ready(async db=>{
  await db.prepare('DELETE FROM visits WHERE day<?').bind(oldest).run();
  return {oldest,through:day(),rows:(await db.prepare(sql).bind(oldest,oldest).all()).results};
 });
}
export async function authorized(h:Headers){
 const stamp=h.get('X-Time')||'',signature=h.get('X-Signature')||'';
 if(!/^\d{13}$/.test(stamp)||Math.abs(Date.now()-Number(stamp))>90000||signature.length!==88)return false;
 try{
 const bytes=(s:string)=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 const key=await crypto.subtle.importKey('spki',bytes('MCowBQYDK2VwAyEAVp+FsK7wcPM279Cq/j/Cc4r/1gWSCMVOHFibM2utY5s='),'Ed25519',false,['verify']);
 return crypto.subtle.verify('Ed25519',key,bytes(signature),new TextEncoder().encode('ti-report-v1/'+stamp));
 }catch{return false}
}
