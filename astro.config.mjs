import { readFileSync, readdirSync, renameSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { LOCALES } from './src/lib/locales.mjs';

const SITE = 'https://dastlauncher.app';
const CC0 = 'https://creativecommons.org/publicdomain/zero/1.0/';

const files = readdirSync('./wallpapers');
const wallpapers = new Map(
  files
    .filter((file) => file.endsWith('.json'))
    .map((file) => {
      const slug = file.slice(0, -'.json'.length);
      const data = JSON.parse(readFileSync(`./wallpapers/${file}`, 'utf8'));
      return [slug, { name: data.name.en, dark: files.includes(`${slug}.dark.webp`) }];
    }),
);

function sitemapAtRoot() {
  return {
    name: 'sitemap-at-root',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        renameSync(
          fileURLToPath(new URL('sitemap-index.xml', dir)),
          fileURLToPath(new URL('sitemap.xml', dir)),
        );
      },
    },
  };
}

export default defineConfig({
  site: SITE,
  base: '/',
  trailingSlash: 'always',
  compressHTML: true,
  i18n: {
    defaultLocale: 'en',
    locales: LOCALES.map((locale) => locale.path),
    routing: { prefixDefaultLocale: true, redirectToDefaultLocale: false },
  },
  integrations: [
    sitemap({
      serialize(item) {
        const match = item.url.match(/\/wallpapers\/[a-z-]+\/([a-z0-9-]+)\/$/);
        const wallpaper = match && wallpapers.get(match[1]);
        if (!wallpaper) return item;
        const img = [
          {
            url: `${SITE}/wallpapers/download/dastlauncher-${match[1]}.webp`,
            title: wallpaper.name,
            license: CC0,
          },
        ];
        if (wallpaper.dark) {
          img.push({
            url: `${SITE}/wallpapers/download/dastlauncher-${match[1]}-dark.webp`,
            title: `${wallpaper.name} (dark)`,
            license: CC0,
          });
        }
        return { ...item, img };
      },
    }),
    sitemapAtRoot(),
  ],
  vite: {
    build: { cssTarget: ['chrome111', 'edge111', 'firefox114', 'safari16.4', 'ios16.4'] },
    resolve: { noExternal: ['@material/material-color-utilities'] },
  },
});
