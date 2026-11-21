// 公開サイトのHTTP応答とSEOヘッダーを確認する。検索登録の可否を保証するものではない。
const origin = 'https://ti-automation-studio.utiltoools.workers.dev';
const paths = ['/', '/robots.txt', '/sitemap.xml', '/services/excel-automation/', '/works/workflow-report-system', '/solutions/excel-transfer-automation/', '/tools/excel-diff'];
const agents = [['通常のブラウザ', 'Mozilla/5.0 (compatible; SiteAudit/1.0)'], ['Googlebotを名乗る取得', 'Googlebot/2.1 (+http://www.google.com/bot.html)']];
for (const [label, agent] of agents) {
  console.log('\n==== '+label+' ====');
  for (const path of paths) {
    try {
      const response = await fetch(origin+path, {redirect:'follow',headers:{'User-Agent':agent,'Accept':'text/html,application/xml,text/plain'},signal:AbortSignal.timeout(18000)});
      const body = await response.text();
      const canonical=body.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)/i)?.[1] ?? '';
      const robots=body.match(/<meta[^>]+name=["']robots["'][^>]+content=["']([^"']+)/i)?.[1] ?? '';
      console.log(JSON.stringify({path,status:response.status,url:response.url,contentType:response.headers.get('content-type'),length:body.length,canonical,robots,challenge:/cf-chl|challenge-platform|just a moment/i.test(body)}));
    } catch(e) {console.log(JSON.stringify({path,error:String(e)}));}
  }
}
