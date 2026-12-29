import {attribution,type Step} from './journey';
import {isTool} from './journey';
type Visit={sid:string;source:string;kind:string;last:number;used:string;seen:string;landing:string};
let current:Visit|undefined;
function skip(){
  return navigator.webdriver||navigator.doNotTrack==='1'||('globalPrivacyControl' in navigator && navigator.globalPrivacyControl)||("prerendering" in document && !!document.prerendering);
}
function begin(){
  const url=new URL(location.href),a=attribution(url,document.referrer);
  let old:Visit|undefined;
  try {old=JSON.parse(sessionStorage.getItem('ti_visit')||'null')}catch{}
  const entry=url.pathname.split('/')[1]||'home';
  const fresh=!old||Date.now()-old.last>1800000||(a.external && performance.getEntriesByType('navigation').some(n=>(n as PerformanceNavigationTiming).type==='navigate'));
  current=!fresh&&old?old:{sid:crypto.randomUUID(),source:a.source,kind:a.kind,last:Date.now(),used:'',seen:'',landing:['tools','stories','industries','contact','solutions','works','services','home'].includes(entry)?entry:'other'};
  if(fresh) step('visit','none');
}
function headers(v:Visit,tool:string){
 return {'X-Visit':v.sid,'X-Channel':v.source,'X-Content':v.kind,'X-Landing':v.landing,'X-Product':tool||'none'};
}
function selectedTool(url:URL) {
  const source = url.searchParams.get('source');
  return source && isTool(source) ? source : '';
}
export function contactHeaders(){
 try{if(!skip()&&current&&Date.now()-current.last<=1800000)return headers(current,selectedTool(new URL(location.href))||current.used||current.seen)}catch{}
 return {};
}
export function step(action:Exclude<Step,'accepted'>,tool=''){
 try {
  if(skip())return;
  if(!current||Date.now()-current.last>1800000)begin();
  const v=current!;
  if(tool&&isTool(tool)){
    if(action==='sample'||action==='result')v.used=tool;
    if(action==='view')v.seen=tool;
  }
  v.last=Date.now();
  try{sessionStorage.setItem('ti_visit',JSON.stringify(v))}catch{}
  void fetch('/api/visit',{method:'POST',headers:{...headers(v,tool||v.used||v.seen),'X-Step':action},referrerPolicy:'origin',credentials:'omit',keepalive:true}).catch(()=>{});
 }catch{}
}
export function start(){
 try{
  if(skip())return;
  if(!current)begin();
  const path=location.pathname.replace(/\/$/,'');
  const t=path.split('/')[2]||'';
  if(path.startsWith('/tools/')&&isTool(t))step('view',t);
  if(path==='/contact')step('form',selectedTool(new URL(location.href)));
  document.addEventListener('click',e=>{
    if(e.defaultPrevented)return;
    const a=e.target instanceof Element?e.target.closest('a'):null;
    if(!a)return;
    if(a.hostname==='coconala.com'||a.hostname==='www.coconala.com')step('out');
    if(a.origin===location.origin&&a.pathname.replace(/\/$/,'')==='/contact') {
      step('contact',selectedTool(new URL(a.href)));
    }
  });
 }catch{}
}
