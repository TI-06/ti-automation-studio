// 公開サイトの全サイトマップURLを検査。GooglebotのUAは模擬であり、本物のGooglebotの到達性は保証しない。
const origin = 'https://ti-automation-studio.utiltoools.workers.dev';
const agents = [
  ['browser', 'Mozilla/5.0 (compatible; SiteAudit/1.0)'],
  ['googlebot-ua-only', 'Googlebot/2.1 (+http://www.google.com/bot.html)'],
];
const decode = s => s.replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&apos;', "'").replaceAll('&lt;', '<').replaceAll('&gt;', '>');
const attr = (tag, key) => tag.match(new RegExp('(?:^|\\s)'+key+'\\s*=\\s*["\']([^"\']*)["\']','i'))?.[1] ?? '';
const tags = (html, name) => [...html.matchAll(new RegExp('<'+name+'\\b[^>]*>','gi'))].map(m=>m[0]);
async function inspect(url, agent) {
  try {
    const response = await fetch(url, {redirect:'manual', headers:{'User-Agent':agent,'Accept':'text/html,application/xml,text/plain'}, signal:AbortSignal.timeout(18000)});
    const body = await response.text();
    const canonical = tags(body,'link').filter(t=>attr(t,'rel').toLowerCase().split(/\s+/).includes('canonical')).map(t=>decode(attr(t,'href')));
    const robots = tags(body,'meta').filter(t=>['robots','googlebot'].includes(attr(t,'name').toLowerCase())).map(t=>({name:attr(t,'name'),content:attr(t,'content')}));
    return {url,status:response.status,location:response.headers.get('location'),contentType:response.headers.get('content-type'),xRobots:response.headers.get('x-robots-tag'),cfMitigated:response.headers.get('cf-mitigated'),bytes:Buffer.byteLength(body),canonical,robots,title:body.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim()??'',challenge:response.headers.get('cf-mitigated')==='challenge'||/<title>\s*Just a moment/i.test(body)||/challenge-platform\/h\/|cf-chl-opt/i.test(body),body};
  } catch(error) { return {url,error:String(error),body:''}; }
}
const clean = ({body,...rest})=>rest;
const sitemap = await inspect(origin+'/sitemap.xml',agents[0][1]);
const robots = await inspect(origin+'/robots.txt',agents[0][1]);
const oldSitemap = await inspect(origin+'/sitemap-index.xml',agents[0][1]);
console.log('SITEMAP',JSON.stringify(clean(sitemap)));
console.log('ROBOTS',JSON.stringify({...clean(robots),text:robots.body.slice(0,5000)}));
console.log('OLD_SITEMAP',JSON.stringify(clean(oldSitemap)));
const rawUrls = [...sitemap.body.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/gi)].map(m=>decode(m[1].trim()));
const urls = [...new Set(rawUrls)].filter(u=>{try{return new URL(u).origin===origin}catch{return false}});
if(sitemap.status!==200 || !urls.length || urls.length!==rawUrls.length){console.error('Sitemap missing, invalid, duplicate or foreign URLs'); process.exitCode=1;}
const totals=[];
const graph = new Map();
const titles = new Map();
const sitemapSet = new Set(urls);
for(const [label,agent] of agents){
  const findings=[];
  for(let i=0;i<urls.length;i+=3){
    const rows=await Promise.all(urls.slice(i,i+3).map(u=>inspect(u,agent)));
    for(const row of rows){
      if(label==='browser' && row.status===200) {
        const links = new Set();
        for(const tag of tags(row.body,'a')){
          const href=decode(attr(tag,'href'));
          if(!href || href.startsWith('#')) continue;
          try { const u=new URL(href,row.url); if(u.origin!==origin) continue; u.hash=''; if(!u.search) links.add(u.toString()); } catch {}
        }
        graph.set(row.url,links);
        if(row.title) titles.set(row.url,row.title);
      }
      const issues=[];
      if(row.error) issues.push('fetch-error');
      if(row.status!==200) issues.push('not-200');
      if(row.status===200 && !row.contentType?.includes('text/html')) issues.push('not-html');
      if(row.challenge) issues.push('challenge');
      if(/noindex|\bnone\b/i.test(row.xRobots??'')||row.robots?.some(r=>/noindex|\bnone\b/i.test(r.content))) issues.push('noindex');
      if(row.canonical?.length!==1 || row.canonical[0]!==row.url) issues.push('canonical-mismatch');
      if(!row.title) issues.push('missing-title');
      if(issues.length) findings.push({url:row.url,issues});
      console.log('PAGE',JSON.stringify({agent:label,...clean(row),issues}));
    }
  }
  totals.push({agent:label,checked:urls.length,passed:urls.length-findings.length,failed:findings.length,findings});
}
console.log('SUMMARY',JSON.stringify({sitemapUrls:urls.length,totals}));
if(totals.some(t=>t.failed)) process.exitCode=1;

const depth = new Map([[origin+'/',0]]);
const queue=[origin+'/'];
for(let i=0;i<queue.length;i++){
  for(const target of graph.get(queue[i])??[]){
    if(sitemapSet.has(target)&&!depth.has(target)){depth.set(target,depth.get(queue[i])+1);queue.push(target);}
  }
}
const inbound = new Map(urls.map(u=>[u,0]));
const offSitemap = new Map();
for(const [source,links] of graph){
  for(const target of links){
    if(target===source) continue;
    if(inbound.has(target)) inbound.set(target,inbound.get(target)+1);
    else { if(!offSitemap.has(target)) offSitemap.set(target,[]); offSitemap.get(target).push(source); }
  }
}
const groups = new Map();
for(const [url,title] of titles){if(!groups.has(title)) groups.set(title,[]);groups.get(title).push(url);}
console.log('LINK_SUMMARY',JSON.stringify({inspected:graph.size,reachable:depth.size,unreachable:urls.filter(u=>!depth.has(u)),maxDepth:Math.max(...depth.values()),pages:urls.map(u=>({url:u,depth:depth.get(u)??null,inbound:inbound.get(u)})),offSitemap:[...offSitemap].map(([url,sources])=>({url,count:sources.length,example:sources[0]})),duplicateTitles:[...groups].filter(([,u])=>u.length>1)}));

 // 入口から本文へ直接進める範囲を記録する。検索登録件数とは別の指標。
const entries = [origin+'/',origin+'/solutions/'];
const direct = new Set(entries.flatMap(entry=>[entry,...(graph.get(entry)??[])]));
const missing = urls.filter(url=>!direct.has(url));
console.log('ENTRY_COVERAGE',JSON.stringify({entries,total:urls.length,covered:urls.length-missing.length,missing}));
if (depth.size !== urls.length) {
  console.error('サイトマップにトップからたどれないURLがあります');
  process.exitCode=1;
}
