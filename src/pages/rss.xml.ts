import type { APIRoute } from 'astro';
import { stories } from '../data/stories';

export const prerender = true;

const escapeXml = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const date = (day: string) => new Date(day + 'T00:00:00+09:00').toUTCString();

export const GET: APIRoute = ({ site }) => {
  if (!site) throw new Error('RSS requires a site URL');
  const entries = [...stories].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  const updated = entries.map(s => s.updatedAt).sort().at(-1);
  const items = entries.map(s => {
    const url = escapeXml(new URL('/stories/' + s.slug + '/', site).href);
    return `<item>
      <title>${escapeXml(s.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="false">ti-studio:story:${escapeXml(s.slug)}</guid>
      <description>${escapeXml(s.description)}</description>
      <category>${escapeXml(s.category)}</category>
      <pubDate>${date(s.publishedAt)}</pubDate>
    </item>`;
  });
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>TI AUTOMATION STUDIO｜読みもの</title>
    <link>${new URL('/stories/', site).href}</link>
    <atom:link href="${new URL('/rss.xml', site).href}" rel="self" type="application/rss+xml" />
    <language>ja</language>
    <description>ExcelやCSV、現場の業務で困ったときの確認方法と実例。</description>
    ${updated ? '<lastBuildDate>' + date(updated) + '</lastBuildDate>' : ''}
    ${items.join('\n    ')}
  </channel>
</rss>`, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
