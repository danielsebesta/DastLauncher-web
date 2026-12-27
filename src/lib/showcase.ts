import { schemeFrom } from './scheme';
import { wallpapers } from './wallpapers';

const SHOWN = ['great-wave', 'blue-morpho', 'poppies', 'fern', 'sunflower'];

export const showcase = SHOWN.flatMap((slug) => wallpapers.find((wallpaper) => wallpaper.slug === slug) ?? []);

export const showcaseCss = () =>
  showcase
    .map(({ slug, seed, tone }) => {
      const roles = Object.entries(schemeFrom(seed, tone === 'dark'))
        .map(([role, hex]) => `--md-${role}:${hex}`)
        .join(';');
      return `:root:has(#look-${slug}:checked){${roles};color-scheme:${tone}}`;
    })
    .join('');
