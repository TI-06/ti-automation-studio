import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';

const BASE = process.env.AUDIT_BASE_URL ?? 'http://127.0.0.1:4321';
const OUTPUT = path.resolve('visual-audit-results');
const WIDTHS = [320, 375, 390, 768, 1024, 1440, 1920];
const PATHS = [
  ['home', '/'],
  ['works', '/works'],
  ['work-detail', '/works/workflow-report-system'],
  ['services', '/services'],
  ['service-detail', '/services/excel-automation/'],
  ['price', '/price'],
  ['about', '/about'],
  ['guide', '/solutions/excel-transfer-automation/'],
  ['guide-vba', '/solutions/vba-repair-outsourcing/'],
  ['guide-pdf', '/solutions/gas-pdf-automation/'],
  ['guide-performance', '/solutions/gas-performance/'],
  ['guide-sheets', '/solutions/spreadsheet-automation/'],
  ['guide-webapp', '/solutions/gas-web-app-development/'],
  ['guide-multi-excel', '/solutions/excel-multiple-files-aggregation/'],
  ['guide-gas-estimate', '/solutions/gas-development-outsourcing/'],
  ['guide-monthly', '/solutions/excel-monthly-aggregation/'],
  ['guide-excel-pdf', '/solutions/excel-pdf-automation/'],
  ['guide-vba-estimate', '/solutions/vba-development-cost/'],
  ['guide-macro-speed', '/solutions/excel-macro-performance/'],
  ['guide-gas-email', '/solutions/gas-mail-automation/'],
  ['guide-python-excel', '/solutions/python-excel-automation/'],
  ['guide-csv', '/solutions/csv-bulk-processing/'],
  ['guide-large-excel', '/solutions/excel-large-data-processing/'],
  ['guide-api-estimate', '/solutions/api-integration-cost/'],
  ['guide-api-operations', '/solutions/api-business-automation/'],
  ['guide-workflow', '/solutions/manual-work-automation/'],
  ['guide-outsourcing', '/solutions/business-automation-outsourcing/'],
  ['reading', '/stories/'],
  ['story-inventory-by-bin', '/stories/inventory-by-bin/'],
  ['story-shipping-notice', '/stories/shipping-notice-check/'],
  ['story-photo-ledger', '/stories/photo-ledger-duplicates/'],
  ['story-invoice', '/stories/invoice-after-approval/'],
  ['story-phone', '/stories/mobile-business-forms/'],
  ['story-cost', '/stories/development-quote-scope/'],
  ['story-security', '/stories/login-is-not-access-control/'],
  ['tools', '/tools'],
  ['excel-diff', '/tools/excel-diff'],
  ['data-cleaner', '/tools/data-cleaner'],
  ['dashboard', '/tools/dashboard-builder'],
  ['diagnosis', '/tools/automation-diagnosis'],
  ['contact', '/contact'],
];
const issues = [];
const report = [];

await fs.mkdir(OUTPUT, { recursive: true });

const browser = await chromium.launch({ headless: true });
try {
  for (const width of WIDTHS) {
    const context = await browser.newContext({
      viewport: { width, height: 860 },
      deviceScaleFactor: 1,
      isMobile: width <= 390,
      hasTouch: width <= 390,
    });
    const page = await context.newPage();
    const runtimeErrors = [];
    page.on('pageerror', error => runtimeErrors.push(error.message));

    for (const [name, route] of PATHS) {
      runtimeErrors.length = 0;
      let response;
      try {
        response = await page.goto(new URL(route, BASE).toString(), {
          waitUntil: 'domcontentloaded', timeout: 20000,
        });
        await page.waitForTimeout(320);
      } catch (e) {
        issues.push(`${name}@${width}: navigation failed: ${e.message}`);
        continue;
      }
      const status = response?.status() ?? 0;
      const dimensions = await page.evaluate(() => {
        const doc = document.documentElement;
        const offenders = [...document.querySelectorAll('body *')]
          .filter(el => {
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) return false;
            const style = window.getComputedStyle(el);
            if (style.visibility === 'hidden' || style.display === 'none' || style.position === 'fixed') return false;
            // Horizontally scrollable tables are expected, but whole-page overflow is not.
            let parent = el.parentElement;
            while (parent) {
              if (/(auto|scroll|hidden|clip)/.test(window.getComputedStyle(parent).overflowX)) return false;
              parent = parent.parentElement;
            }
            return r.right > window.innerWidth + 3 || r.left < -3;
          })
          .slice(0, 8)
          .map(el => ({
            tag: el.tagName.toLowerCase(),
            cls: typeof el.className === 'string' ? el.className.slice(0,70) : '',
            right: Math.round(el.getBoundingClientRect().right),
          }));
        return {
          viewport: window.innerWidth,
          documentWidth: doc.scrollWidth,
          overflow: Math.round(doc.scrollWidth - window.innerWidth),
          offenders,
        };
      });
      // Mobile layout viewport can expand beyond the requested screen width and hide overflow.
      if (dimensions.viewport > width + 4 || dimensions.documentWidth > width + 4) {
        issues.push(`${name}@${width}: layout width ${dimensions.viewport}/${dimensions.documentWidth} exceeds requested ${width}px; ${JSON.stringify(dimensions.offenders)}`);
      }
      if (status !== 200) issues.push(`${name}@${width}: HTTP ${status}`);
      if (dimensions.overflow > 3) issues.push(`${name}@${width}: document overflow ${dimensions.overflow}px; ${JSON.stringify(dimensions.offenders)}`);

      if (name === 'home') {
        const imageHealth = await page.evaluate(() =>
          [...document.querySelectorAll('.tool-card-preview, .home-work-visual img')]
            .map(el => {
              const rect = el.getBoundingClientRect();
              return { src:el.getAttribute('src'), width:rect.width, height:rect.height, fit:getComputedStyle(el).objectFit };
            })
        );
        for (const img of imageHealth) {
          if (img.fit !== 'contain') issues.push(`home@${width}: image is cropped: ${img.src} fit=${img.fit}`);
          if (img.height > img.width * .8) issues.push(`home@${width}: image too tall: ${img.src} ${Math.round(img.width)}x${Math.round(img.height)}`);
        }
        const headlineLines = await page.locator('.hero h1').evaluate(el => {
          const style=getComputedStyle(el);
          return el.getBoundingClientRect().height / parseFloat(style.lineHeight);
        });
        if (headlineLines > 3.2) issues.push(`home@${width}: heading wraps to ${headlineLines.toFixed(1)} lines`);
        // 実績プレビューは自動再生しない。手動切替時に画像・説明・リンクが連動するか。
        const sceneTabs=page.locator('[data-showcase-switcher] [data-scene-image]');
        if(await sceneTabs.count()!==3){
          issues.push(`home@${width}: showcase tab count is not 3`);
        }else{
          try{
            await sceneTabs.nth(1).click();
            const newSource=await page.locator('[data-showcase-image]').getAttribute('src');
            const newTitle=await page.locator('[data-showcase-title]').textContent();
            const pressed=await sceneTabs.nth(1).getAttribute('aria-pressed');
            const manualAutoplay=await page.locator('[data-showcase-switcher]').getAttribute('data-autoplay');
            if(manualAutoplay!=='false') issues.push(`home@${width}: manual choice did not stop autoplay`);
            if(newSource!=='/portfolio/vehicle-management-sample.svg'||newTitle!=='車両管理'||pressed!=='true'){
              issues.push(`home@${width}: manual showcase switching failed`);
            }
            await sceneTabs.nth(0).click();
          }catch(error){issues.push(`home@${width}: showcase interaction ${error?.message??error}`);}
        }
        try {
          const phases = await page.locator('.process-phase-card').count();
          const steps = await page.locator('.process-phase-steps li').count();
          if (phases !== 3 || steps !== 6) issues.push(`home@${width}: process phases ${phases}, steps ${steps}`);
          const clipped = await page.locator('.process-phase-card').evaluateAll(cards =>
            cards.some(card => {
              const r = card.getBoundingClientRect();
              return r.width < 240 || r.right > window.innerWidth + 3;
            })
          );
          if (clipped) issues.push(`home@${width}: process card outside readable width`);
        } catch(e) { issues.push(`home@${width}: process layout ${e.message}`); }
      }
      if (name === 'tools') {
        const panel = page.locator('.preview-list');
        await panel.locator('summary').click();
        const previews=await page.locator('.tool-product-preview img').evaluateAll(imgs =>
          imgs.map(img=>{
            const r=img.getBoundingClientRect();
            return {ratio:r.height/r.width,fit:getComputedStyle(img).objectFit};
          })
        );
        if(previews.length!==4) issues.push(`tools@${width}: expected 4 images, got ${previews.length}`);
        for(const preview of previews){
          if(preview.fit!=='contain'||!preview.ratio||preview.ratio>.8)
            issues.push(`tools@${width}: image cropped or stretched: ${JSON.stringify(preview)}`);
        }
        await panel.locator('summary').click();
        await page.evaluate(()=>window.scrollTo(0,0));
      }
      if (name.startsWith('story-')) {
        const figures = await page.locator('.story-figure img').evaluateAll(imgs => imgs.map(img => {
          const r=img.getBoundingClientRect(),s=getComputedStyle(img);
          return { naturalWidth:img.naturalWidth,naturalHeight:img.naturalHeight,ratio:r.width ? r.height/r.width : 0,fit:s.objectFit };
        }));
        if (!figures.length) issues.push(`story@${width}: missing diagram`);
        for (const img of figures) {
          if (img.naturalWidth < 100 || img.fit !== 'contain' || img.ratio > .8) {
            issues.push(`story@${width}: bad figure layout ${JSON.stringify(img)}`);
          }
        }
        const h1 = await page.locator('.story-article-header h1').count();
        if (!h1) issues.push(`story@${width}: missing title`);
      }
      if (name === 'reading') {
        // Article inventory changes independently of the three featured slots.
        const xml = await page.request.get(new URL('/sitemap.xml', BASE).href);
        if (!xml.ok()) throw new Error('Could not read published stories from sitemap');
        const expected = [...(await xml.text()).matchAll(/<loc>([^<]+)<\/loc>/g)]
          .map(([,url]) => new URL(url).pathname).filter(path => /^\/stories\/[^/]+\/$/.test(path));
        const articleLinks = await page.locator('.stories-card-grid .story-tile').evaluateAll(
          cards => cards.map(card => card.getAttribute('href')));
        const featured = await page.locator('.stories-featured-grid .story-tile').evaluateAll(
          cards => cards.map(card => card.getAttribute('href')));
        if (!expected.length || new Set(articleLinks).size !== expected.length ||
            articleLinks.length !== expected.length || expected.some(url => !articleLinks.includes(url)))
          issues.push(`reading@${width}: article cards do not match sitemap (${articleLinks.length}/${expected.length})`);
        if (featured.length !== 3 || new Set(featured).size !== 3 || featured.some(url => !articleLinks.includes(url)))
          issues.push(`reading@${width}: expected three distinct featured articles from the list`);
        const overlappingFeaturedCards=await page.locator('.stories-featured-grid .story-tile').evaluateAll(cards =>
          cards.filter(card => {
            const picture=card.querySelector('.story-tile-image');
            const body=card.querySelector('.story-tile-body');
            if (!picture || !body) return true;
            const a=picture.getBoundingClientRect(),b=body.getBoundingClientRect();
            const overlapX=a.right > b.left+5 && b.right > a.left+5;
            const overlapY=a.bottom > b.top+5 && b.bottom > a.top+5;
            return overlapX && overlapY;
          }).length
        );
        if (overlappingFeaturedCards) issues.push(`reading@${width}: image overlaps article title in ${overlappingFeaturedCards} cards`);
      }
      if (name === 'services') {
        const count = await page.locator('.service-index-card').count();
        if (count !== 5) issues.push(`services@${width}: expected 5 services, got ${count}`);
      }
      if (name === 'about') {
        // 運営者紹介の現行レイアウトに合わせてチェックする（旧 .about-capability は未使用）。
        const cardCount = await page.locator('.about-v2-skill').count();
        if (cardCount !== 6) issues.push(`about@${width}: expected 6 capabilities, got ${cardCount}`);
        const profileCount = await page.locator('.about-v2-identity').count();
        if (profileCount !== 1) issues.push(`about@${width}: profile card missing`);
        const caseCount = await page.locator('.about-v2-case').count();
        if (caseCount !== 3) issues.push(`about@${width}: expected 3 work links, got ${caseCount}`);
      }
      if (name.startsWith('guide')) {
        try {
          const toc = page.locator('.solution-toc');
          if (!(await toc.isVisible())) issues.push(`${name}@${width}: guide table of contents not visible`);
          const sections = await page.locator('.solution-practical-section').count();
          if (sections !== 2) issues.push(`${name}@${width}: expected 2 practical sections, got ${sections}`);
          const practicalLinks = await toc.locator('a[href^="#guide-practical-"]').count();
          if (practicalLinks !== 2) issues.push(`${name}@${width}: expected 2 deep links, got ${practicalLinks}`);
          if (width <= 390) {
            const hiddenHeader = await page.locator('.solution-practical-example thead').first().evaluate(el => {
              return window.getComputedStyle(el).position === 'absolute';
            }).catch(() => null);
            if (hiddenHeader === false) issues.push(`${name}@${width}: mobile example should be stacked`);
          }
        } catch (e) { issues.push(`${name}@${width}: guide readability ${e.message}`); }
      }
      if (width <= 768) {
        try {
          const menu = page.locator('[data-mobile-menu]');
          await menu.locator('summary').click();
          if (!(await menu.evaluate(el => el.open))) issues.push(`${name}@${width}: menu did not open`);
          await page.keyboard.press('Escape');
          if (await menu.evaluate(el => el.open)) issues.push(`${name}@${width}: Escape did not close menu`);
        } catch(e) {
          issues.push(`${name}@${width}: mobile menu interaction: ${e.message}`);
        }
      }

      if (width <= 768 && (name === 'excel-diff' || name === 'data-cleaner')) {
        const root = page.locator(name === 'excel-diff' ? '[data-excel-diff-app]' : '[data-cleaner-app]');
        try {
          const nav = root.locator('[data-tool-mobile-nav]');
          if (!(await nav.isVisible())) issues.push(`${name}@${width}: tool tabs hidden`);
          for (const target of ['result','detail','setup']) {
            await nav.locator(`[data-mobile-view="${target}"]`).click();
            const active = await root.getAttribute('data-mobile-active');
            if (active !== target) issues.push(`${name}@${width}: expected tab ${target}, got ${active}`);
            if (!(await root.locator(`[data-mobile-panel="${target}"]`).isVisible())) issues.push(`${name}@${width}: ${target} panel invisible`);
          }
        } catch(e) {issues.push(`${name}@${width}: tab interaction: ${e.message}`);}
      }

      if (name === 'works') {
        try {
          const filter = page.locator('[data-work-filter="api"]');
          await filter.click();
          const shown = await page.locator('[data-work-category]:visible').count();
          if (shown !== 1) issues.push(`works@${width}: api filter expected 1 case, got ${shown}`);
          await page.locator('[data-work-filter="all"]').click();
          const all = await page.locator('[data-work-category]:visible').count();
          if (all !== 8) issues.push(`works@${width}: all filter expected 8 cases, got ${all}`);
        } catch(e) {issues.push(`works@${width}: case filtering: ${e.message}`);}
      }

      if (name === 'dashboard' && width <= 768) {
        try {
          const menu = page.locator('[data-dashboard-export-menu]');
          if (await menu.evaluate(el => el.open)) issues.push(`dashboard@${width}: export should start collapsed`);
          await menu.locator('summary').click();
          if (!(await menu.evaluate(el => el.open))) issues.push(`dashboard@${width}: export did not open`);
        } catch(e) {issues.push(`dashboard@${width}: export menu: ${e.message}`);}
      }
      if (runtimeErrors.length) issues.push(`${name}@${width}: JS errors ${runtimeErrors.join(' | ').slice(0,400)}`);

      await page.screenshot({ path: path.join(OUTPUT,`${name}-${width}.png`), animations: 'disabled', fullPage: false });
      report.push({ page: name, width, httpStatus: status, ...dimensions, runtimeErrors: [...runtimeErrors] });
    }
    await context.close();
  }
  await fs.writeFile(path.join(OUTPUT, 'audit-report.json'), JSON.stringify({ report, issues }, null, 2));
  process.stdout.write(`Responsive audit: ${report.length} viewports tested; ${issues.length} issues.\n`);
  for (const issue of issues) process.stdout.write(`ISSUE: ${issue}\n`);
  if (issues.length) process.exitCode = 1;
} finally {
  await browser.close();
}
