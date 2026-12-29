import { schemeFrom } from './scheme';
import { wallpapers } from './wallpapers';

const SHOWN = ['great-wave', 'luna-moth', 'jellyfish', 'monarchs', 'starry-night-moon'];

export const showcase = SHOWN.flatMap((slug) => wallpapers.find((wallpaper) => wallpaper.slug === slug) ?? []);

const roles = (seed: string, isDark: boolean) =>
  Object.entries(schemeFrom(seed, isDark))
    .map(([role, hex]) => `--md-${role}:${hex}`)
    .join(';');

export function showcaseCss() {
  const rules = (isDark: boolean) =>
    showcase.map(({ slug, seed }) => `:root:has(#look-${slug}:checked){${roles(seed, isDark)}}`).join('');
  return `${rules(false)}@media(prefers-color-scheme:dark){${rules(true)}}`;
}
