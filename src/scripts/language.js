const locales = document.currentScript.dataset.locales.split(' ');

const pathOf = (tag) => {
  const language = tag.toLowerCase().split('-')[0];
  return { iw: 'he', pt: 'pt-br' }[language] ?? language;
};

const chosen = () => {
  try {
    return localStorage.getItem('language');
  } catch {
    return null;
  }
};

const wanted = [chosen(), ...(navigator.languages ?? []).map((tag) => pathOf(tag))].find((path) =>
  locales.includes(path),
);

if (wanted && wanted !== 'en') {
  const veil = document.createElement('style');
  veil.textContent = 'body>*{visibility:hidden}';
  document.head.append(veil);
  location.replace(`${wanted}/${location.search}${location.hash}`);
}
