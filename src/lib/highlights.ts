import { wallpapers } from './wallpapers';

const FOCUS: Record<string, string> = {
  'moonlit-sky': '50% 18%',
  'meadow-sage': '50% 38%',
  'golden-river': '50% 46%',
  'sunset-boat': '50% 90%',
  rhodochrosite: '50% 82%',
  kingfisher: '50% 62%',
};

export const highlights = Object.entries(FOCUS).flatMap(([slug, focus]) => {
  const wallpaper = wallpapers.find((candidate) => candidate.slug === slug);
  return wallpaper ? [{ wallpaper, focus }] : [];
});
