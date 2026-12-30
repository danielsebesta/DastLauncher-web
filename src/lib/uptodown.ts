import { UPTODOWN } from './links';

interface AppListing {
  '@type'?: string;
  url?: string;
  mainEntity?: {
    '@type'?: string;
    interactionStatistic?: {
      interactionType?: string;
      userInteractionCount?: unknown;
    };
  };
}

function downloadCount(html: string): number {
  const scripts = html.matchAll(/<script\b[^>]*\btype=['"]application\/ld\+json['"][^>]*>([\s\S]*?)<\/script>/gi);
  for (const [, source] of scripts) {
    if (!source) continue;
    let listing: AppListing | null;
    try {
      listing = JSON.parse(source) as AppListing | null;
    } catch {
      continue;
    }
    const app = listing?.mainEntity;
    if (listing?.['@type'] !== 'WebPage' || listing.url !== UPTODOWN || app?.['@type'] !== 'MobileApplication') continue;

    const stat = app.interactionStatistic;
    if (stat?.interactionType !== 'https://schema.org/DownloadAction') continue;
    const value = stat.userInteractionCount;
    const count = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
    if (typeof count === 'number' && Number.isSafeInteger(count) && count >= 0) return count;
  }
  throw new Error('DastLauncher download count is missing from the Uptodown listing');
}

export async function uptodownDownloads(): Promise<number | undefined> {
  try {
    const response = await fetch(UPTODOWN, {
      headers: { accept: 'text/html', 'user-agent': 'dastlauncher-site' },
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) throw new Error(`Uptodown answered ${response.status}`);
    return downloadCount(await response.text());
  } catch (error) {
    console.warn('Using GitHub download counts only.', error instanceof Error ? error.message : error);
    return undefined;
  }
}
