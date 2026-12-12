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
for(const [label,agent] of agents){
  const findings=[];
  for(let i=0;i<urls.length;i+=3){
    const rows=await Promise.all(urls.slice(i,i+3).map(u=>inspect(u,agent)));
    for(const row of rows){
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
