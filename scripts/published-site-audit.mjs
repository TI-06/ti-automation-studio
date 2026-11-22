import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';

const BASE = process.env.LIVE_SITE_URL ?? 'https://ti-automation-studio.utiltoools.workers.dev/';
const OUT = path.resolve('published-site-audit');
const WIDTHS = [1440, 390, 320];
const ROUTES = [
  ['home', '/'], ['services', '/services'], ['works', '/works'],
  ['tools', '/tools'], ['stories', '/stories'], ['about', '/about'],
  ['price', '/price'], ['contact', '/contact'],
  ['work-invoice', '/works/workflow-report-system/'],
  ['tool-excel', '/tools/excel-diff'], ['tool-data', '/tools/data-cleaner'],
  ['story-excel', '/stories/excel-csv-cleanup/'],
  ['guide-excel', '/solutions/excel-transfer-automation/'],
];
const errors = [], warnings = [], results = [];
await fs.mkdir(OUT, { recursive: true });

const browser = await chromium.launch({ headless: true });
try {
  for (const width of WIDTHS) {
    const context = await browser.newContext({
      viewport: { width, height: width === 1440 ? 900 : 844 },
      deviceScaleFactor: 1, isMobile: width <= 390,
      hasTouch: width <= 390, reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    let pageErrors = [];
    page.on('pageerror', e => pageErrors.push(e.message));
    for (const [name, route] of ROUTES) {
      pageErrors = [];
      let response;
      try {
        response = await page.goto(new URL(route, BASE).href, {
          waitUntil: 'domcontentloaded', timeout: 30000,
        });
        await page.waitForTimeout(400);
        await page.evaluate(() => document.fonts.ready);
      } catch (e) {
        errors.push(`${name}@${width}: navigation failed: ${e.message}`);
        continue;
      }
      const status = response?.status() ?? 0;
      const data = await page.evaluate(() => {
        const visible = el => {
          const box = el.getBoundingClientRect();
          const style = getComputedStyle(el);
          return box.width > 0 && box.height > 0 &&
            box.top < innerHeight && box.bottom > 0 &&
            style.display !== 'none' && style.visibility !== 'hidden';
        };
        const doc = document.documentElement;
        const images = [...document.images].filter(visible);
        const h1 = [...document.querySelectorAll('h1')].map(el => el.textContent?.trim().replace(/\s+/g, ' '));
        const offenders = [...document.querySelectorAll('body *')].filter(el => {
          if (!visible(el)) return false;
          const r = el.getBoundingClientRect();
          if (r.right <= innerWidth + 4 && r.left >= -4) return false;
          for (let p = el.parentElement; p; p = p.parentElement) {
            if (/(auto|scroll|clip|hidden)/.test(getComputedStyle(p).overflowX)) return false;
          }
          return true;
        }).slice(0, 5).map(el => ({
          tag:el.tagName, cls:String(el.className).slice(0, 55),
          left:Math.round(el.getBoundingClientRect().left),
          right:Math.round(el.getBoundingClientRect().right)
        }));
        return {
          title: document.title, h1, viewport: innerWidth,
          documentWidth: doc.scrollWidth,
          overflow: Math.max(0, Math.round(doc.scrollWidth - innerWidth)), offenders,
          metaDescription:document.querySelector('meta[name="description"]')?.content ?? '',
          robots:document.querySelector('meta[name="robots"]')?.content ?? '',
          canonical:document.querySelector('link[rel="canonical"]')?.href ?? '',
          visibleImages:images.map(el => ({
            src:el.getAttribute('src'), loaded:el.complete && el.naturalWidth > 0,
            width:el.naturalWidth, fit:getComputedStyle(el).objectFit,
          })),
          visibleLinks:[...document.querySelectorAll('a[href]')].filter(visible).length,
        };
      });
      if (data.viewport > width + 4 || data.documentWidth > width + 4) {
        const culprits = await page.evaluate(requestedWidth =>
          [...document.querySelectorAll('body *')]
            .map(el => {
              const r = el.getBoundingClientRect();
              const st = getComputedStyle(el);
              return {tag:el.tagName, cls:String(el.className).slice(0,72),
                left:Math.round(r.left), right:Math.round(r.right),
                width:Math.round(r.width), minWidth:st.minWidth,
                whiteSpace:st.whiteSpace, overflowX:st.overflowX,
                text:(el.textContent??'').trim().replace(/\s+/g,' ').slice(0,52)};
            })
            .filter(x => x.right > requestedWidth + 4 || x.width > requestedWidth + 4)
            .sort((a,b)=>(b.right-a.right) || (b.width-a.width)).slice(0,12), width);
        errors.push(`${name}@${width}: layout viewport ${data.viewport}px, content ${data.documentWidth}px, expected <= ${width}px; offenders ${JSON.stringify(culprits)}`);
        process.stdout.write(`OVERFLOW_DIAGNOSTIC ${name}@${width} ${JSON.stringify(culprits)}\n`);
      }
      if (status !== 200) errors.push(`${name}@${width}: HTTP ${status}`);
      if (data.overflow > 4) errors.push(`${name}@${width}: horizontal overflow ${data.overflow}px ${JSON.stringify(data.offenders)}`);
      if (data.h1.length !== 1) errors.push(`${name}@${width}: expected one H1, got ${data.h1.length}`);
      if (!data.title || !data.metaDescription) warnings.push(`${name}@${width}: missing page title or meta description`);
      if (name !== 'contact' && !data.canonical) warnings.push(`${name}@${width}: canonical URL not found`);
      if (data.robots.toLowerCase().includes('noindex') && name !== 'contact')
        errors.push(`${name}@${width}: accidentally noindex`);
      for (const img of data.visibleImages.filter(el => !el.loaded)) {
        warnings.push(`${name}@${width}: visible image failed or did not finish loading: ${img.src}`);
      }
      if (pageErrors.length) errors.push(`${name}@${width}: JS errors ${pageErrors.join(' | ').slice(0,350)}`);
      if (width <= 390) {
        const menu = page.locator('[data-mobile-menu]');
        if (await menu.count()) {
          try {
            await menu.locator('summary').click({timeout:2500});
            if (!(await menu.evaluate(el => el.open))) errors.push(`${name}@${width}: mobile menu did not open`);
            await page.keyboard.press('Escape');
            if (await menu.evaluate(el => el.open)) errors.push(`${name}@${width}: mobile menu did not close`);
          } catch(e) { errors.push(`${name}@${width}: mobile menu interaction ${e.message.slice(0,140)}`); }
        } else warnings.push(`${name}@${width}: mobile menu selector missing`);
      }
      if (name === 'works' && width === 390) {
        try {
          await page.locator('[data-work-filter="api"]').click({timeout:2500});
          const count = await page.locator('[data-work-category]:visible').count();
          if (count !== 1) errors.push(`works@390: API filter expected 1 card, got ${count}`);
          await page.locator('[data-work-filter="all"]').click({timeout:2500});
        } catch (e) { errors.push(`works@390: filter interaction ${e.message.slice(0,130)}`); }
      }
      if (name === 'contact') {
        const form = await page.locator('#contact-form').count();
        if (!form) errors.push(`contact@${width}: form missing`);
        for (const id of ['email', 'problem', 'consent']) {
          if (!(await page.locator(`#${id}`).count())) errors.push(`contact@${width}: required field ${id} missing`);
        }
        // Read-only: never submit the form.
      }
      await page.evaluate(() => window.scrollTo(0,0));
      await page.screenshot({path:path.join(OUT, `${name}-${width}.jpg`),type:'jpeg',quality:56,fullPage:false,animations:'disabled'});
      // Preview pixels from the actual website can be inspected in this connected chat.
      if ([1440,390].includes(width) && ['home','works','tools','stories','about','contact'].includes(name)) {
        const preview = await page.screenshot({type:'jpeg',quality:32,fullPage:false,animations:'disabled'});
        process.stdout.write(`LIVE_PREVIEW ${name}@${width} ${preview.toString('base64')}\n`);
      }
      results.push({name,route,width,status,...data,pageErrors});
      process.stdout.write(`PAGE ${name}@${width}: HTTP ${status}, width ${data.documentWidth}/${width}, h1=${JSON.stringify(data.h1[0]??'')}, images=${data.visibleImages.length}\n`);
    }
    await context.close();
  }
  const uniqueWarnings = [...new Set(warnings)];
  const summary = {base:BASE,checkedAt:new Date().toISOString(),pages:results.length,errors,warnings:uniqueWarnings,results};
  await fs.writeFile(path.join(OUT,'report.json'),JSON.stringify(summary,null,2));
  const md = [
    '# Published website: PC / Mobile audit',
    '',`- URL: ${BASE}`,'- Widths: 1440px, 390px, 320px',
    `- Loaded page views: ${results.length}`,
    `- Errors: ${errors.length}`,`- Warnings: ${uniqueWarnings.length}`,'',
    '## Page statuses','',
    '| Page | Width | HTTP | Overflow | H1 |',
    '|---|---:|---:|---:|---|',
    ...results.map(r=>`| ${r.name} | ${r.width} | ${r.status} | ${r.overflow}px | ${String(r.h1[0]??'').replaceAll('|','/').slice(0,55)} |`),
    '', '## Errors',...(errors.length ? errors.map(x=>`- ${x}`):['- None']),
    '', '## Warnings',...(uniqueWarnings.length ? uniqueWarnings.map(x=>`- ${x}`):['- None']),
    '', 'Full JSON and screenshots are in the workflow artifact.',
    'Form submission deliberately not tested.',
  ].join('\n');
  await fs.writeFile(path.join(OUT,'summary.md'),md);
  if (process.env.GITHUB_STEP_SUMMARY) await fs.appendFile(process.env.GITHUB_STEP_SUMMARY,md+'\n');
  process.stdout.write(`LIVE_AUDIT_RESULT ${JSON.stringify({pages:results.length,errors,warnings:uniqueWarnings})}\n`);
  if (errors.length) process.exitCode = 1;
} finally {
  await browser.close();
}