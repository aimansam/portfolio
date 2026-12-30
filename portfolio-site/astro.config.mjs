import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import sites from '../content/site/sites.json' with { type: 'json' };

export default defineConfig({
  site: sites.sites.portfolio,
  outDir: '../dist/portfolio',
  build: { format: 'preserve' },
  integrations: [react()],
  devToolbar: { enabled: false },
  vite: { plugins: [tailwindcss()] }
});
