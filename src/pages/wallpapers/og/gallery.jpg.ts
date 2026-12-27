import { fileURLToPath } from 'node:url';
import type { APIRoute } from 'astro';
import { root } from 'astro:config/server';
import sharp from 'sharp';
import { DEFAULT_SEED, schemeFrom } from '../../../lib/scheme';
import { COLLECTIONS } from '../../../lib/collections';
import { originalFile, wallpapers } from '../../../lib/wallpapers';

const CANVAS = { width: 1200, height: 630 };
const TILE = { width: 188, height: 418, gap: 18, corner: 36 };
const COLUMNS = 7;
const BADGE = 232;

const mask = Buffer.from(
  `<svg width="${TILE.width}" height="${TILE.height}"><rect width="100%" height="100%" rx="${TILE.corner}"/></svg>`,
);

const tile = (slug: string) =>
  sharp(fileURLToPath(originalFile(slug)))
    .resize(TILE.width, TILE.height)
    .composite([{ input: mask, blend: 'dest-in' }])
    .png()
    .toBuffer();

async function badge() {
  const halo = Buffer.from(
    `<svg width="${BADGE + 32}" height="${BADGE + 32}"><rect width="100%" height="100%" rx="80" fill="${schemeFrom(DEFAULT_SEED, true).surface}"/></svg>`,
  );
  const icon = await sharp(fileURLToPath(new URL('public/icon.svg', root)), { density: 300 })
    .resize(BADGE, BADGE)
    .png()
    .toBuffer();
  return sharp(halo)
    .composite([{ input: icon, left: 16, top: 16 }])
    .png()
    .toBuffer();
}

export const GET: APIRoute = async () => {
  const slugs = COLLECTIONS.flatMap(
    (id) => wallpapers.find(({ collection }) => collection === id)?.slug ?? [],
  ).slice(0, COLUMNS * 2);
  const columns = Math.ceil(slugs.length / 2);
  const left = Math.round((CANVAS.width - (columns * (TILE.width + TILE.gap) - TILE.gap)) / 2);
  const tiles = await Promise.all(
    slugs.map(async (slug, index) => {
      const column = Math.floor(index / 2);
      const top = (column % 2 === 0 ? -130 : -300) + (index % 2) * (TILE.height + TILE.gap);
      const input = await tile(slug);
      const x = left + column * (TILE.width + TILE.gap);
      const from = Math.max(0, -top);
      const height = Math.min(TILE.height - from, CANVAS.height - Math.max(0, top));
      const visible = await sharp(input).extract({ left: 0, top: from, width: TILE.width, height }).toBuffer();
      return { input: visible, left: x, top: Math.max(0, top) };
    }),
  );
  const background = schemeFrom(DEFAULT_SEED, true).surface;
  const middle = { left: (CANVAS.width - BADGE - 32) / 2, top: (CANVAS.height - BADGE - 32) / 2 };
  const image = await sharp({ create: { ...CANVAS, channels: 3, background } })
    .composite([...tiles, { input: await badge(), ...middle }])
    .jpeg({ quality: 80 })
    .toBuffer();
  return new Response(new Uint8Array(image), { headers: { 'Content-Type': 'image/jpeg' } });
};
