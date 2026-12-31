const POLICY = 'https://raw.githubusercontent.com/danielsebesta/DastLauncher/main/docs/privacy.md';

export async function privacyPolicy(): Promise<string> {
  const response = await fetch(POLICY, { headers: { 'user-agent': 'dastlauncher-site' } });
  if (!response.ok) throw new Error(`GitHub answered ${response.status} for the privacy policy`);
  return response.text();
}
