import { BASE, ORIGIN } from './site.mjs';

const LINK_HOST = 'github.com';
const DOCS_HOST = 'docs.github.com';
const CONTACT = 'mailto:daniel@sebesta.dev';
const OBTAINIUM_HOST = 'apps.obtainium.imranr.dev';
const VIRUSTOTAL_HOST = 'www.virustotal.com';
const ZAPSTORE_HOST = 'zapstore.dev';
const UPTODOWN_PAGE = 'https://dastlauncher.en.uptodown.com/android';

export function problemWithReference({ kind, address }, from, files, sources) {
  if (address === '' && kind !== 'link') return 'An address is empty.';
  if (address.startsWith('data:') && kind === 'load') return null;
  const url = URL.parse(address, from);
  if (!url) return `The address "${address}" is not valid.`;
  if (kind === 'address' && !address.startsWith(`${ORIGIN}/`)) {
    return `The address "${address}" must be absolute and start with ${ORIGIN}/.`;
  }
  if (url.origin !== ORIGIN) return problemWithForeignAddress(kind, address, url, sources);
  if (!url.pathname.startsWith(BASE)) return `The address "${address}" is outside ${BASE}.`;

  const path = decodePath(url.pathname.slice(BASE.length));
  if (path === null) return `The address "${address}" is not valid.`;
  if (files.has(path.endsWith('/') || path === '' ? `${path}index.html` : path)) return null;
  if (files.has(`${path}/index.html`)) return `The address "${address}" lacks the closing slash.`;
  const similar = [...files].find((file) => file.toLowerCase() === path.toLowerCase());
  return similar
    ? `The address "${address}" differs from the file ${similar} in letter case.`
    : `The address "${address}" leads to no file.`;
}

function problemWithForeignAddress(kind, address, url, sources) {
  if (kind !== 'link') return `"${address}" loads from another origin.`;
  const isAllowedLink =
    sources.has(address) ||
    address === UPTODOWN_PAGE ||
    address === CONTACT ||
    (url.protocol === 'https:' && [LINK_HOST, DOCS_HOST, OBTAINIUM_HOST, VIRUSTOTAL_HOST, ZAPSTORE_HOST].includes(url.hostname));
  return isAllowedLink
    ? null
    : `The external link "${address}" is not on the allowlist.`;
}

function decodePath(path) {
  try {
    return decodeURIComponent(path);
  } catch {
    return null;
  }
}
