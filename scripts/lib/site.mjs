export const ORIGIN = 'https://dastlauncher.app';
export const BASE = '/';

export const addressOf = (file) => `${ORIGIN}${BASE}${file.replace(/(^|\/)index\.html$/, '$1')}`;
