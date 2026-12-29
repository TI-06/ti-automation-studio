import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

import staticRoutes from './scripts/static-routes.mjs';

export default defineConfig({
  output: 'static',
  integrations: [staticRoutes()],
  // Prepare the file worker's dependencies before the first inspection to avoid a dev reload.
  vite: { optimizeDeps: { include: ['@zip.js/zip.js', 'saxes'] } },
  adapter: cloudflare(),
  session: false,
  site: 'https://ti-automation-studio.utiltoools.workers.dev',
});
