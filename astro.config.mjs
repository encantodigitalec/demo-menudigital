import { defineConfig } from 'astro/config';

export default defineConfig({
  output: 'static',
  site: 'https://encantodigitalec.github.io',
  base: process.env.MENU_BASE || '/demo-menudigital',
  trailingSlash: 'always',
  build: { format: 'directory' },
  devToolbar: { enabled: false },
});
