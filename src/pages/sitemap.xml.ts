import type { APIRoute } from 'astro';
import { jobs } from '../workbench/catalog.mjs';
import { checks } from '../data/file-checks';
import { services } from '../data/services';
import { works } from '../data/works';
import { solutions } from '../data/solutions';
import { stories } from '../data/stories';
import { publishedTools } from '../data/tools';
import { coreCanonicalPaths } from '../lib/canonical-core';
import { significantUpdates } from '../data/content-updates';

const FALLBACK_SITE = new URL('https://ti-automation-studio.utiltoools.workers.dev');

// Search Console向けにWorker実行ではなく、ビルド時に静的XMLとして生成する。
export const prerender = true;


const standaloneServicePaths = [
  '/services/gas-repair',
  '/services/vba-repair',
];

const escapeXml = (value: string) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');

import { sectors } from '../data/industries';
const industryPaths = ['/industries/', ...sectors.map(s=>'/industries/'+s.slug+'/')];
const collectPaths = () => {
  const paths = new Set<string>([
    ...coreCanonicalPaths,
    ...industryPaths,
    '/tools/freight-audit',
    ...jobs.map(j => '/tools/' + j.slug),
    ...Object.keys(checks).map(slug => '/tools/'+slug),
    ...standaloneServicePaths,
    ...services.map((service) => `/services/${service.slug}/`),
    ...works.map((work) => `/works/${work.slug}`),
    ...solutions.map((solution) => `/solutions/${solution.slug}/`),
    '/stories/',
    ...stories.map((story) => `/stories/${story.slug}/`),
    ...publishedTools.map((tool) => tool.href),
  ]);

  return [...paths];
};

export const GET: APIRoute = ({ site }) => {
  const base = site ?? FALLBACK_SITE;
  const urls = collectPaths();
  const storyDates = new Map(stories.map(story => [`/stories/${story.slug}/`, story.updatedAt]));

  const body = urls
    .map((path) => {
      const loc = escapeXml(new URL(path, base).toString());
      const lastmod = industryPaths.includes(path) ? "2026-12-27" : significantUpdates[path] ?? storyDates.get(path);
      const dateElement = lastmod && /^\d{4}-\d{2}-\d{2}$/.test(lastmod) ? `\n    <lastmod>${lastmod}</lastmod>` : '';
      return `  <url>\n    <loc>${loc}</loc>${dateElement}\n  </url>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
