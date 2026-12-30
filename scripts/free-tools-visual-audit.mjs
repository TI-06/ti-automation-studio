import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';

const base = process.env.AUDIT_BASE_URL || 'https://ti-automation-studio.utiltoools.workers.dev/';
const output = path.resolve('free-tools-audit');
const extraTools = [
  ['excel-health','/tools/excel-health','#sample'],
  ['csv-check','/tools/csv-check','#sample'],
  ['excel-links','/tools/excel-links','#sample'],
  ['schedule-demo','/works/construction-site-operations#weekly-demo','#weekly-demo .btn-primary'],
];
const pages = [
  ...extraTools,
  ['freight','/tools/freight-audit','#sample'],
  ['home-tools', '/', null],
  ['tools', '/tools', null],
  ['excel', '/tools/excel-diff', '[data-sample]'],
  ['cleaner', '/tools/data-cleaner', '[data-cleaner-sample]'],
  ['dashboard', '/tools/dashboard-builder', '[data-dashboard-sample]'],
  ['diagnosis', '/tools/automation-diagnosis', '[data-diagnosis-sample]'],
];
const sizes = [1440,390,320];
const results = [], issues = [], warnings = [];
await fs.mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true});
try{
  for(const width of sizes){
    const context=await browser.newContext({
      viewport:{width,height:width===1440?900:844},
      deviceScaleFactor:1,isMobile:width<500,hasTouch:width<500,locale:'ja-JP',reducedMotion:'reduce'
    });
    const page=await context.newPage();
    await page.route('**/api/tool-event',route=>route.fulfill({status:204}));
    let runtimeErrors=[];
    page.on('pageerror',e=>runtimeErrors.push(e.message));
    for(const [name,route,sampleSelector] of pages){
      runtimeErrors=[];
      let status=0;
      try{
        const res=await page.goto(new URL(route,base).href,{waitUntil:'domcontentloaded',timeout:30000});
        status=res?.status()||0;
        await page.waitForTimeout(700);
      }catch(e){issues.push(name+'@'+width+': navigation '+e.message);continue;}
      const values=await page.evaluate(()=>{
        const find=(sel)=>{
          const el=document.querySelector(sel);if(!el)return null;
          const s=getComputedStyle(el),r=el.getBoundingClientRect();
          return {tag:el.tagName,selector:sel,bg:s.backgroundColor,color:s.color,border:s.borderColor,
            opacity:s.opacity,fontSize:s.fontSize,lineHeight:s.lineHeight,
            rect:{x:Math.round(r.x),y:Math.round(r.y),width:Math.round(r.width),height:Math.round(r.height)}};
        };
        const imgs=[...document.images].filter(img=>{const r=img.getBoundingClientRect();
          return r.height>0 && r.top<innerHeight+100 && r.bottom>-100;
        })
          .map(img=>({src:img.currentSrc.split('/').pop(),loaded:img.complete&&img.naturalWidth>0}));
        return {title:document.title,width:innerWidth,docWidth:document.documentElement.scrollWidth,
          h1:[...document.querySelectorAll('h1')].map(x=>x.textContent?.trim()),
          imageCount:imgs.length,brokenImages:imgs.filter(i=>!i.loaded),
          shell:find('.tool-app-shell'),panel:find('.tool-panel'),workspace:find('.tool-workspace'),
          input:find('.tool-file-zone'),button:find('.tool-button'),productCard:find('.tool-product-card'),
          hero:find('.tools-product-hero'),purpose:find('.tools-purpose-nav'),
          cards:document.querySelectorAll('.tool-product-card').length,
          extraLinks:[...document.querySelectorAll('[data-kind="ファイル診断"] .open-tool')].map(a=>a.getAttribute('href')),
          demos:[...document.querySelectorAll('.demo-links a, .directory-actions a')].map(a=>a.getAttribute('href')),
          goals:document.querySelectorAll('nav.tools-purpose-nav .tools-purpose-grid .open-tool').length};
      });
      if(status!==200)issues.push(name+'@'+width+': HTTP '+status);
      if(values.width>width+4||values.docWidth>width+4)
        issues.push(name+'@'+width+': viewport overflow '+values.width+'/'+values.docWidth);
      if(values.brokenImages.length)issues.push(name+'@'+width+': broken images '+JSON.stringify(values.brokenImages));
      if(values.h1.length!==1)issues.push(name+'@'+width+': expected 1 h1');
      if(name==='tools'&&(values.cards!==4||values.goals!==13))
        issues.push('tools@'+width+': card links mismatch '+values.cards+'/'+values.goals);
      if(name==='tools'){
        const checks = extraTools.filter(([, , selector])=>selector==='#sample');
        if(values.extraLinks.length!==checks.length || checks.some(([,url])=>!values.extraLinks.includes(url)))
          issues.push('tools@'+width+': diagnostic links mismatch '+values.extraLinks.join(','));
        for(const url of ['/works/construction-site-operations#weekly-demo','/solutions/#monthly-stock',
            '/tools/excel-diff#sample','/tools/data-cleaner#sample','/tools/dashboard-builder#sample','/tools/automation-diagnosis#sample',
            ...checks.map(([,url])=>url+'#sample'),
            ...['freight-audit','crew-plan','delivery-audit','order-converter','bakery-plan','stay-cleaning'].map(slug=>'/tools/'+slug+'#sample')]){
          if(!values.demos.includes(url)) issues.push('tools@'+width+': missing demo '+url);
        }
      }
      if(name==='excel'||name==='cleaner'){
        if(width<=390){
          const nav=page.locator('[data-tool-mobile-nav]');
          if(!(await nav.isVisible()))issues.push(name+'@'+width+': mobile tabs hidden');
          else{
            for(const v of ['result','detail','setup']){
              try{
                await nav.locator('[data-mobile-view="'+v+'"]').click({timeout:2500});
                const val=await page.locator('[data-mobile-active]').first().getAttribute('data-mobile-active');
                if(val!==v)issues.push(name+'@'+width+': mobile tab '+v+' did not switch, got '+val);
              }catch(e){issues.push(name+'@'+width+': tab '+v+' '+e.message.slice(0,90));}
            }
          }
        }
      }
      await page.evaluate(()=>window.scrollTo(0,0));
      await page.screenshot({path:path.join(output,name+'-'+width+'-start.jpg'),type:'jpeg',quality:72,animations:'disabled'});
      if(name==='home-tools'){
        const section=page.locator('.premium-tools-section');
        if(await section.count()){
          await section.scrollIntoViewIfNeeded();
          await page.screenshot({path:path.join(output,name+'-'+width+'-section.jpg'),type:'jpeg',quality:74,animations:'disabled'});
        }else issues.push('home-tools@'+width+': section missing');
      }
      if(name==='tools'){
        await page.locator(".preview-list > summary").click();
        const cards=page.locator('.tool-product-card');
        if(await cards.count()){
          await cards.first().scrollIntoViewIfNeeded();
          await page.screenshot({path:path.join(output,name+'-'+width+'-card.jpg'),type:'jpeg',quality:72,animations:'disabled'});
          await cards.last().scrollIntoViewIfNeeded();
          await page.screenshot({path:path.join(output,name+'-'+width+'-last.jpg'),type:'jpeg',quality:72,animations:'disabled'});
        }
      }
      if(sampleSelector && await page.locator(sampleSelector).count()){
        try{
          await page.locator(sampleSelector).first().scrollIntoViewIfNeeded();
          await page.locator(sampleSelector).first().click({timeout:5000});
          if(name==='excel') {
            await page.locator('[data-run-compare]').click({timeout:10000});
            await page.locator('[data-diff-body] tr').first().waitFor({state:'visible',timeout:10000});
          }
          if(name==='cleaner') await page.locator('.cleaner-issue-card').first().waitFor({state:'visible',timeout:10000});
          if(name==='diagnosis') await page.locator('[data-diagnosis-report]').waitFor({state:'visible',timeout:10000});
          if(name==='dashboard') await page.locator('.dashboard-widget').first().waitFor({state:'visible',timeout:10000});
          if(name==='freight'){
            await page.locator('#report:not([hidden]) > h2').waitFor({state:'visible',timeout:10000});
            if(await page.locator('#report .metrics strong').last().innerText()!=='＋120円')
              issues.push(name+'@'+width+': incorrect net difference');
          }else if(sampleSelector==='#sample') await page.locator('#report:not([hidden]) h2').waitFor({state:'visible',timeout:10000});
          if(name==='schedule-demo') await page.locator('[data-plan]').filter({hasText:'未確認'}).waitFor({state:'visible',timeout:5000});
          await page.waitForTimeout(1900);
          if(name==='dashboard' && await page.locator('.dashboard-widget-tools button').evaluateAll(buttons=>buttons.some(b=>b.offsetWidth && (b.scrollHeight>b.clientHeight+1 || b.scrollWidth>b.clientWidth+1))))issues.push(name+'@'+width+': clipped widget controls');
          const resultWidth=await page.evaluate(()=>document.documentElement.scrollWidth);
          if(resultWidth>width+4)issues.push(name+'@'+width+': result overflow '+resultWidth);
          if(width<=390 && ['excel','cleaner','dashboard'].includes(name)){
            const selector=name==='dashboard'?'[data-dashboard-title]':'[data-tool-mobile-nav]';
            const rect=await page.locator(selector).boundingBox();
            if(!rect || rect.y<54 || rect.y+rect.height>844)issues.push(name+'@'+width+': result navigation obscured '+JSON.stringify(rect));
          }

          await page.screenshot({path:path.join(output,name+'-'+width+'-sample.jpg'),type:'jpeg',quality:70,animations:'disabled'});
          const sampleResult=await page.evaluate(()=>({
            h2:[...document.querySelectorAll('h2')].filter(e=>e.getBoundingClientRect().height>0).slice(0,6).map(x=>x.textContent?.trim()),
            errors:[...document.querySelectorAll('[role="alert"]')].filter(e=>getComputedStyle(e).display!=='none'&&e.textContent?.trim()).map(x=>x.textContent?.trim().slice(0,150))
          }));
          results.push({name,width,sampleResult,stage:'sample'});
        }catch(e){issues.push(name+'@'+width+': sample action '+e.message.slice(0,180));}
      }else if(sampleSelector)issues.push(name+'@'+width+': sample button unavailable '+sampleSelector);
      if(runtimeErrors.length)issues.push(name+'@'+width+': JS '+runtimeErrors.join(' | ').slice(0,180));
      results.push({name,width,status,...values,runtimeErrors:[...runtimeErrors]});
      process.stdout.write('TOOL_AUDIT '+JSON.stringify({name,width,status,docWidth:values.docWidth,
       panel:values.panel?.bg,workspace:values.workspace?.bg,sample:sampleSelector,images:values.imageCount})+'\n');
    }
    await context.close();
  }
  const report={date:new Date().toISOString(),base,results,issues,warnings};
  await fs.writeFile(path.join(output,'report.json'),JSON.stringify(report,null,2));
  process.stdout.write('TOOL_AUDIT_SUMMARY '+JSON.stringify({results:results.length,issues,warnings})+'\n');
  if(issues.length)process.exitCode=1;
}finally{await browser.close();}
