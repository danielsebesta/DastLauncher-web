import type { Locale } from './locale';
import { LOCALES } from './locales.mjs';

export type Section = 'launcher' | 'wallpapers';

export const REPOSITORY = 'https://github.com/danielsebesta/DastLauncher-web';
export const LAUNCHER = 'https://github.com/danielsebesta/DastLauncher';
export const RELEASES = `${LAUNCHER}/releases/latest`;
export const RELEASE_NOTES = `${LAUNCHER}/releases`;
export const LICENSE = `${LAUNCHER}/blob/main/LICENSE`;
export const LISTS = {
  'Open Source Android Apps': 'https://github.com/pcqpcq/open-source-android-apps/blob/master/categories/personalization.md',
  'Awesome Android Root': 'https://github.com/awesome-android-root/awesome-android-root/blob/main/docs/apps-and-modules/customization.md',
  Xingshu: 'https://github.com/xszn/xszn.github.io/blob/main/src/software/system.md',
};
export const VIRUSTOTAL = 'https://www.virustotal.com/gui/file/';
export const PACKAGE = 'dev.sebesta.dastlauncher';
export const CERTIFICATE = '9b09716513c6a5b1893cd80c769c30f1f2e9b383e9baeefcf8c96dbf6a738917';
export const ZAPSTORE = `https://zapstore.dev/apps/${PACKAGE}`;
export const UPTODOWN = 'https://dastlauncher.en.uptodown.com/android';
export const OBTAINIUM = `https://apps.obtainium.imranr.dev/redirect?r=obtainium://add/${LAUNCHER}`;

export const file = (path: string) => `${import.meta.env.BASE_URL}${path}`;
export const PRIVACY = file('privacy/');
export const pageLink = (locale: Locale, slug = '', section: Section = 'wallpapers') => {
  const prefix = section === 'wallpapers' ? 'wallpapers/' : '';
  const detail = slug ? `${slug}/` : '';
  return file(`${prefix}${locale.path}/${detail}`);
};
export const absolutePage = (locale: Locale, slug = '', section: Section = 'wallpapers') =>
  new URL(pageLink(locale, slug, section), import.meta.env.SITE).href;
export const absoluteFile = (path: string) => new URL(path, import.meta.env.SITE).href;

export function alternates(slug = '', section: Section = 'wallpapers') {
  const languages = LOCALES.map((locale) => ({
    lang: locale.lang,
    href: absolutePage(locale, slug, section),
  }));
  const fallback = slug
    ? absolutePage(LOCALES[0]!, slug, section)
    : absoluteFile(section === 'wallpapers' ? file('wallpapers/') : import.meta.env.BASE_URL);
  return [...languages, { lang: 'x-default', href: fallback }];
}
