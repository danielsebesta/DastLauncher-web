const REPOSITORY_API = 'https://api.github.com/repos/danielsebesta/DastLauncher';

interface Release {
  assets: { name: string; download_count: number }[];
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

async function downloads() {
  let total = 0;
  for (let page = 1; ; page++) {
    const releases = await read<Release[]>(`/releases?per_page=100&page=${page}`);
    for (const release of releases) {
      for (const asset of release.assets) if (asset.name.endsWith('.apk')) total += asset.download_count;
    }
    if (releases.length < 100) return total;
  }
}

async function load() {
  const [repository, total] = await Promise.all([read<{ stargazers_count: number }>(''), downloads()]);
  return { stars: repository.stargazers_count, downloads: total };
}

export const popularity = load().catch((error: Error) => {
  if (process.env['CI']) throw error;
  console.warn(error.message);
  return undefined;
});
