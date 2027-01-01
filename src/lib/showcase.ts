import { declarations, schemeFrom } from './scheme';
import { wallpapers } from './wallpapers';

export const DAY_LOOK = 'comet';
export const NIGHT_LOOK = 'lighthouse';
const SHOWN = [
  { slug: DAY_LOOK },
  { slug: NIGHT_LOOK, darkSeed: '#77749e' },
  { slug: 'torii-in-mist', darkSeed: '#4b6980' },
  { slug: 'amoled-outline-2' },
  { slug: 'goats-beard' },
];

export const showcase = SHOWN.flatMap(({ slug, darkSeed }) => {
  const wallpaper = wallpapers.find((entry) => entry.slug === slug);
  if (!wallpaper) return [];
  return [darkSeed && wallpaper.dark ? { ...wallpaper, image: wallpaper.dark, seed: darkSeed } : wallpaper];
});

export function showcaseCss() {
  const rules = (isDark: boolean) =>
    showcase.map(({ slug, seed }) => `:root:has(#look-${slug}:checked){${declarations(schemeFrom(seed, isDark))}}`).join('');
  const chosen = (part: (slug: string) => string) =>
    showcase.map(({ slug }) => `:root:has(#look-${slug}:checked) ${part(slug)}`).join();
  const beforeChoice = 'html:not(:has([name=look]:checked))';
  const first = (slug: string, isDark: boolean) =>
    showcase
      .filter((wallpaper) => wallpaper.slug === slug)
      .map(({ seed }) => `${beforeChoice}{${declarations(schemeFrom(seed, isDark))}}${beforeChoice} [data-art='${slug}']{display:block;opacity:1}`)
      .join('');
  return [
    `@media(prefers-color-scheme:light){${first(DAY_LOOK, false)}}`,
    `@media(prefers-color-scheme:dark){${first(NIGHT_LOOK, true)}}`,
    rules(false),
    `@media(prefers-color-scheme:dark){${rules(true)}}`,
    `${chosen((slug) => `[data-art='${slug}']`)}{display:block;opacity:1}`,
    `${chosen((slug) => `[data-pick='${slug}']`)}{--look-selected:1;--look-surface:var(--md-secondary-container);--look-color:var(--md-on-secondary-container);--look-shape:20px}`,
  ].join('');
}
