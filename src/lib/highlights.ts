import { wallpapers } from './wallpapers';

const FOCUS: Record<string, string> = {
  macaw: '70% 24%',
  cranes: '50% 82%',
  'crown-imperial': '50% 50%',
  'cartwheel-galaxy': '60% 52%',
  'iris-and-roses': '60% 78%',
  'fly-agaric': '55% 84%',
  azurite: '45% 66%',
  'sea-nettle': '70% 58%',
};

export const highlights = Object.entries(FOCUS).flatMap(([slug, focus]) => {
  const wallpaper = wallpapers.find((candidate) => candidate.slug === slug);
  return wallpaper ? [{ wallpaper, focus }] : [];
});
