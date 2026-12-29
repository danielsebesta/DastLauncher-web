import { file } from './links';

interface Face {
  family: string;
  name: string;
  weight: string;
  range: string;
}

interface Fallback {
  family: string;
  fonts: string[];
  weight: string;
  size: number;
}

const LATIN =
  'U+20-7E,U+A0-17F,U+218-21B,U+2000-200A,U+2010-2027,U+202F-203A,U+20AC,U+2122,U+2190-2193,U+2212';
const CYRILLIC = 'U+400-45F,U+490-491';
const CLOCK = 'U+20,U+30-3A,U+41,U+4D,U+50,U+A0,U+202F';

const TEXT_FONTS: Record<string, string> = { Latn: 'allo-text-latin', Cyrl: 'allo-text-cyrillic' };

const FACES: Face[] = [
  { family: 'Allo', name: 'allo-text-latin', weight: '400 500', range: LATIN },
  { family: 'Allo', name: 'allo-text-cyrillic', weight: '400 500', range: CYRILLIC },
  { family: 'Allo Display', name: 'allo-display-latin', weight: '600', range: LATIN },
  { family: 'Allo Clock', name: 'allo-clock', weight: '800', range: CLOCK },
];

const ASCENT = 96.875;
const DESCENT = 24.12;
const FALLBACKS: Fallback[] = [
  { family: 'Allo Fallback', fonts: ['Arial', 'ArialMT', 'Roboto'], weight: '400 500', size: 105.2 },
  { family: 'Allo Display Fallback', fonts: ['Arial Bold', 'Arial-BoldMT', 'Roboto Bold', 'Roboto-Bold'], weight: '600', size: 89.7 },
];

const urlOf = (name: string) => file(`fonts/${name}.woff2`);

const faceCss = ({ family, name, weight, range }: Face) =>
  `@font-face{font-family:'${family}';src:url(${urlOf(name)}) format('woff2');` +
  `font-weight:${weight};font-display:swap;unicode-range:${range}}`;

const scaled = (metric: number, size: number) => `${((metric / size) * 100).toFixed(2)}%`;

const fallbackCss = ({ family, fonts, weight, size }: Fallback) =>
  `@font-face{font-family:'${family}';src:${fonts.map((font) => `local('${font}')`).join()};` +
  `font-weight:${weight};size-adjust:${size}%;ascent-override:${scaled(ASCENT, size)};` +
  `descent-override:${scaled(DESCENT, size)};line-gap-override:0%}`;

export const fontCss = [...FACES.map(faceCss), ...FALLBACKS.map(fallbackCss)].join('');

export function textFontUrl(lang: string) {
  const name = TEXT_FONTS[new Intl.Locale(lang).maximize().script ?? ''];
  return name && urlOf(name);
}
