import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
mkdirSync('premium-design-preview', { recursive: true });
const target = process.env.SITE_URL ?? 'https://ti-automation-studio.utiltoools.workers.dev/?utm_source=chatgpt.com';
const browser = await chromium.launch({ headless:true });
const configurations = [{width:1440,height:900},{width:390,height:844}];
for (const viewport of configurations) {
 const page=await browser.newPage({viewport,deviceScaleFactor:1});
 await page.goto(target,{waitUntil:'networkidle',timeout:45000});
 await page.evaluate(()=>document.fonts.ready);
 await page.evaluate(() => document.querySelectorAll('astro-dev-toolbar').forEach(el=>el.remove()));
 await page.waitForTimeout(500);
 const report = await page.evaluate(()=>{
   const elems=['.hero h1','.section-title','.tool-card-preview','.home-work-visual img','.portfolio-card-visual img','.recent-case-note > img'];
   const found=[];
   for(const selector of elems){
     for (const el of [...document.querySelectorAll(selector)].slice(0,8)){
       const r=el.getBoundingClientRect();const st=getComputedStyle(el);
       const text=el.tagName==='IMG'?'':el.textContent.trim().replace(/\s+/g,' ');
       const im=el.tagName==='IMG'?{src:el.getAttribute('src'),natural: [el.naturalWidth,el.naturalHeight]}:{};
       found.push({selector,tag:el.tagName,preview:text.slice(0,80),width:Math.round(r.width),height:Math.round(r.height),fontSize:st.fontSize,lineHeight:st.lineHeight,fit:st.objectFit,ratio:st.aspectRatio,overflow:st.overflow,...im});
     }
   }
   return {width:innerWidth,scrollWidth:document.documentElement.scrollWidth,found};
 });
 console.log('AUDIT_METRICS_'+viewport.width+' '+JSON.stringify(report));
 // 画面が自動で切り替わることを証明するため、切替前と後を撮影する。
 const showcase=page.locator('[data-hero-showcase]');
 if(await showcase.count()){
   await showcase.scrollIntoViewIfNeeded();
   await page.waitForTimeout(500);
   const before=await page.locator('[data-showcase-image]').getAttribute('src');
   const beforeShot=await page.screenshot({type:'jpeg',quality:62,fullPage:false});
   console.log('MOTION_BEFORE_'+viewport.width+'='+beforeShot.toString('base64'));
   await page.waitForTimeout(5700);
   const after=await page.locator('[data-showcase-image]').getAttribute('src');
   const afterShot=await page.screenshot({type:'jpeg',quality:62,fullPage:false});
   console.log('MOTION_AFTER_'+viewport.width+'='+afterShot.toString('base64'));
   console.log('MOTION_AUTO_'+viewport.width+' '+JSON.stringify({before,after,changed:before!==after}));
   if(before===after)throw new Error('Automatic motion did not switch the showcased system');
   const tabs=page.locator('[data-showcase-switcher] [data-scene-image]');
   await tabs.last().click();
   const autoplay=await page.locator('[data-showcase-switcher]').getAttribute('data-autoplay');
   console.log('MOTION_MANUAL_'+viewport.width+' '+JSON.stringify({autoplay,selected:await page.locator('[data-showcase-title]').textContent()}));
   if(autoplay!=='false') throw new Error('Manual selection did not pause automatic motion');
 }
  const shots=[['first',null],['tool','.tool-card-preview'],['works','.home-work-visual'],['character','.creator-identity']];
 for(const [name,selector] of shots){
   if(selector && await page.locator(selector).count()===0)continue;
   if(selector)await page.locator(selector).first().scrollIntoViewIfNeeded();
   else await page.evaluate(() => window.scrollTo({top:0,behavior:'instant'}));
   await page.waitForTimeout(850);
   const b=await page.screenshot({type:'jpeg',quality:52,fullPage:false});
   writeFileSync('premium-design-preview/'+viewport.width+'-'+name+'.jpg',b);
   console.log('AUDIT_IMAGE_'+viewport.width+'_'+name+'='+b.toString('base64'));
 }
 for(const [routeName,route,sel] of [['works','/works','.portfolio-featured-card .portfolio-card-visual'],['tools','/tools','.tool-product-card'],['services','/services','.service-index-card'],['about','/about','.about-identity-inline'],['reading','/stories/','.stories-featured-grid'],['story-invoice','/stories/invoice-after-approval/','.story-figure'],['story-phone','/stories/mobile-business-forms/','.story-figure']]){
   await page.goto(new URL(route,target).toString(),{waitUntil:'domcontentloaded',timeout:45000});
   await page.evaluate(()=>document.fonts.ready);
   await page.evaluate(() => document.querySelectorAll('astro-dev-toolbar').forEach(el=>el.remove()));
   const location=page.locator(sel).first();
   if(await location.count())await location.scrollIntoViewIfNeeded();
   await page.waitForTimeout(300);
   const metric=await page.evaluate((selector)=>{
      const el=document.querySelector(selector);
      if(!el)return null;
      const im=el.querySelector('img');
      const r=el.getBoundingClientRect();
      return {section:selector,width:r.width,height:r.height,title:document.querySelector('h1')?.textContent?.trim(),image:im?{width:im.getBoundingClientRect().width,height:im.getBoundingClientRect().height,fit:getComputedStyle(im).objectFit}:null};
   },sel);
   console.log('AUDIT_ROUTE_METRICS_'+viewport.width+'_'+routeName+' '+JSON.stringify(metric));
   const b=await page.screenshot({type:'jpeg',quality:52,fullPage:false});
   writeFileSync('premium-design-preview/'+viewport.width+'-'+routeName+'.jpg',b);
   console.log('AUDIT_ROUTE_IMAGE_'+viewport.width+'_'+routeName+'='+b.toString('base64'));
 }
 await page.close();
}
await browser.close();