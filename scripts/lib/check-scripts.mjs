import { Script } from 'node:vm';

const MAX_BYTES = 3000;
const MAX_STAGE_BYTES = 700_000;
const STAGE_FILE = /_astro[\\/](?:stage|LauncherPage\.astro_astro_type_script)[^\\/]*\.js$/;
const XML_NAMESPACE = /^http:\/\/www\.w3\.org\//;
const JAVASCRIPT_TYPE = /^$|^module$|javascript$/i;
const FOREIGN_ADDRESS = /["'`]((?:(?:https?|wss?):)?\/\/[^"'`\s$]+)/gi;

export function checkScripts(scriptFiles, pages, report) {
  const places = new Map(scriptFiles.map(({ file, text }) => [text, file]));
  for (const page of pages) {
    for (const script of inlineScriptsOf(page)) if (!places.has(script)) places.set(script, page.file);
  }
  for (const [script, file] of places) {
    const mistake = STAGE_FILE.test(file) ? undefined : syntaxErrorIn(script);
    if (mistake) report.add(file, `A script cannot run: ${mistake}.`);
    for (const [, address] of script.matchAll(FOREIGN_ADDRESS)) {
      if (!(STAGE_FILE.test(file) && XML_NAMESPACE.test(address))) report.add(file, `A script contains the address "${address}" of another origin.`);
    }
  }
  const size = (belongs) =>
    [...places].reduce((bytes, [script, file]) => bytes + (belongs(file) ? Buffer.byteLength(script) : 0), 0);
  const total = size((file) => !STAGE_FILE.test(file));
  if (total >= MAX_BYTES) {
    report.add('dist', `All scripts together have ${total} bytes; they must stay under ${MAX_BYTES}.`);
  }
  const stage = size((file) => STAGE_FILE.test(file));
  if (stage >= MAX_STAGE_BYTES) {
    report.add('dist', `The landing page stage has ${stage} bytes; it must stay under ${MAX_STAGE_BYTES}.`);
  }
}

function syntaxErrorIn(script) {
  try {
    new Script(script);
    return undefined;
  } catch (error) {
    return error.message;
  }
}

function inlineScriptsOf({ elements }) {
  return elements.flatMap(({ name, attributes, text }) => {
    const isInlineScript = name === 'script' && text.trim() !== '' && JAVASCRIPT_TYPE.test(attributes.type ?? '');
    const handlers = Object.keys(attributes).filter((attribute) => attribute.startsWith('on'));
    return [...(isInlineScript ? [text] : []), ...handlers.map((handler) => attributes[handler])];
  });
}
