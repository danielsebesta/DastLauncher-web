import { uptodownDownloads } from './uptodown';

const REPOSITORY_API = 'https://api.github.com/repos/danielsebesta/DastLauncher';

interface Release {
  tag_name: string;
  prerelease: boolean;
  assets: { name: string; size: number; download_count: number; digest: string | null; browser_download_url: string }[];
}

async function read<T>(path: string): Promise<T> {
  const token = process.env['GITHUB_TOKEN'];
  const response = await fetch(`${REPOSITORY_API}${path}`, {
    headers: {
      accept: 'application/vnd.github+json',
      'user-agent': 'dastlauncher-site',
      ...(token && { authorization: `Bearer ${token}` }),
    },
  });
  if (!response.ok) throw new Error(`GitHub API answered ${response.status} for ${path || 'the repository'}`);
  return (await response.json()) as T;
}

async function releases() {
  const all: Release[] = [];
  for (let page = 1; ; page++) {
    const batch = await read<Release[]>(`/releases?per_page=100&page=${page}`);
    all.push(...batch);
    if (batch.length < 100) return all;
  }
}

async function load() {
  const [repository, published, uptodown] = await Promise.all([
    read<{ stargazers_count: number }>(''),
    releases(),
    uptodownDownloads(),
  ]);
  const github = published
    .flatMap((release) => release.assets)
    .reduce((total, asset) => total + (asset.name.endsWith('.apk') ? asset.download_count : 0), 0);
  const downloads = github + (uptodown ?? 0);
  const latest = published.find((release) => !release.prerelease);
  const version = latest?.tag_name.replace(/^v/, '');
  const apk = latest?.assets.find((asset) => asset.name.endsWith('.apk'));
  const sha256 = apk?.digest?.replace(/^sha256:/, '');
  return {
    stars: repository.stargazers_count,
    downloads,
    uptodown,
    version,
    sha256,
    apk: apk?.browser_download_url,
    size: apk?.size,
  };
}

export const popularity = load().catch((error: Error) => {
  if (process.env['CI']) throw error;
  console.warn(error.message);
  return undefined;
});
