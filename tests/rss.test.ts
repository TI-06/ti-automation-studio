import { expect, it } from 'vitest';
import { SaxesParser } from 'saxes';
import { stories } from '../src/data/stories';
import { GET } from '../src/pages/rss.xml';

it('配信先を変更しても全記事を一度ずつ公開日順に配信し、記事IDを維持する', async () => {
  const site = new URL('https://example.org');
  const response = await GET({site} as never);
  const xml = await response.text();
  new SaxesParser({xmlns:true}).write(xml).close();
  expect(response.headers.get('Content-Type')).toContain('application/rss+xml');
  const items = xml.split('<item>').slice(1);
  expect(items).toHaveLength(stories.length);
  const sorted = [...stories].sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt));
  items.forEach((item,i)=>{
    const s = sorted[i];
    expect(item).toContain('<link>https://example.org/stories/'+s.slug+'/</link>');
    expect(item).toContain('<guid isPermaLink="false">ti-studio:story:'+s.slug+'</guid>');
    expect(item).toContain('<pubDate>'+new Date(s.publishedAt+'T00:00:00+09:00').toUTCString()+'</pubDate>');
  });
});
