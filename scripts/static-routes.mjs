import { appendFile, readFile, rename } from 'node:fs/promises';

// Workers serves /foo.html at /foo, and /foo/index.html at /foo/.
// Keep the published sitemap URLs even for indexes with child directories.
export default function staticRoutes() {
  return {
    name: 'ti-static-routes',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const sitemap = await readFile(new URL('sitemap.xml', dir), 'utf8');
        const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)]
          .map(([, url]) => new URL(url).pathname);
        if (!paths.includes('/') || new Set(paths).size !== paths.length) {
          throw new Error('Missing homepage or duplicate sitemap URL');
        }
        const rules = [];
        for (const path of [...paths, '/privacy']) {
          const stem = path.slice(1).replace(/\/$/, '');
          const file = new URL(stem ? stem + '/index.html' : 'index.html', dir);
          const html = await readFile(file, 'utf8');
          const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
          if (!canonical || new URL(canonical).pathname !== path) {
            throw new Error(`Static canonical mismatch: ${path} -> ${canonical}`);
          }
          if (!stem) continue;
          if (!path.endsWith('/')) await rename(file, new URL(stem + '.html', dir));
          const alias = path.endsWith('/') ? '/' + stem : path + '/';
          rules.push(`${alias} ${path} 308`);
        }
        await appendFile(new URL('_redirects', dir), '\n' + rules.join('\n') + '\n');
        logger.info(`Verified ${paths.length} sitemap pages and privacy`);
      },
    },
  };
}
