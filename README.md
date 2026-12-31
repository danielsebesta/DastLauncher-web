# DastLauncher

This repository contains the website and wallpaper gallery for [DastLauncher](https://github.com/danielsebesta/DastLauncher), an Android launcher you can use with one hand.

**[Visit the DastLauncher website](https://dastlauncher.app/)** · **[Open the gallery](https://dastlauncher.app/wallpapers/)**

![Sixteen wallpapers with flowers and plants on dark backgrounds](docs/wallpapers.webp)

## Use a wallpaper

1. Open [the gallery](https://dastlauncher.app/wallpapers/) on your phone, choose a picture, and tap **Download**.
2. Touch and hold an empty spot on your DastLauncher home screen, then tap **Wallpaper**.
3. In the app that opens, choose the picture you downloaded.

Each download is a 1440 × 3200 WebP image. You can use it with any launcher.

## Run it locally

You need Node.js 24.

```sh
npm ci
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Starts the site at `http://localhost:4321/` and reloads it as you edit |
| `npm test` | Validates wallpapers, translations, and types, then builds and tests the site |
| `npm run build` | Builds the site into `dist/` |
| `npm run preview` | Serves the built site |

| Address | Content |
|---|---|
| `/` | Launcher language choice |
| `/<locale>/` | Localized launcher landing page |
| `/privacy/` | Privacy policy from `docs/privacy.md` in the launcher repository |
| `/wallpapers/` | Gallery language choice |
| `/wallpapers/<locale>/` | Localized wallpaper gallery |
| `/wallpapers/<locale>/<slug>/` | Wallpaper detail |
| `/wallpapers/download/<file>.webp` | Byte-identical wallpaper download |

## Add a wallpaper

```sh
npm run add -- picture.png wild-rose "Wild rose" plants pink nano-banana-3
npm run add -- picture.png sea-fan "Sea fan" life red "Ernst Haeckel, Kunstformen der Natur, 1904" https://commons.wikimedia.org/wiki/File:Haeckel_Gorgonida.jpg
```

Pass the arguments in this order.

1. the picture
2. a slug for the address
3. the English name
4. a collection listed in `src/lib/collections.ts`
5. a color from this list — `red`, `pink`, `orange`, `yellow`, `green`, `blue`, `violet` or `white`
6. `nano-banana-3` for a generated picture, or the artist, title, and year in quotes followed by the URL of the original

Use a 9:20 image at least 1440 × 3200 pixels in size.

The first example creates two files.

- `wallpapers/wild-rose.webp`, the picture as visitors download it
- `wallpapers/wild-rose.json`, its name, collection, color, source, and the color seed for its page. The tone determines whether the preview uses white or black text

To add a dark version, use the same crop as the light image. The command saves it as `wallpapers/<slug>.dark.webp`.

```sh
npm run add-dark -- picture-at-night.png wild-rose
```

If the original page omits the licensing terms, set `source.rights` to the URL of a page that lists them. For a new collection, add its ID to `src/lib/collections.ts` and translate `collection.<id>` in every language.

Add translated wallpaper names to the same JSON file. The gallery uses the English name when a translation is missing. Read [CONTRIBUTING.md](CONTRIBUTING.md) before you open a pull request.

## Publishing

On each push to `main`, [the Pages workflow](.github/workflows/pages.yml) tests the site, builds it, and publishes it to GitHub Pages at `https://dastlauncher.app/`. Pull requests are only tested. The custom domain is stored in `public/CNAME`.

For a fork, select **GitHub Actions** under **Settings > Pages > Source** and set your custom domain. If its address differs, change it in `astro.config.mjs`, `scripts/lib/site.mjs` and `public/CNAME`, and the link to the repository in `src/lib/links.ts`.

## Languages

The website and the launcher are both available in English, Czech, Slovak, German, Spanish, French, Hungarian, Italian, Dutch, Polish, Brazilian Portuguese, Turkish, Ukrainian, Arabic and Hebrew. Each language has its own file in `src/i18n/`.

## Licenses and image sources

Each wallpaper page lists the source recorded in its JSON file.

- Nano Banana 3 (Google Gemini) generated the plant illustrations.
- The other wallpapers use public domain or CC0 works adapted for phone screens. Cropping and color adjustments mean the images may look different from the originals. DNA is drawn from the positions of the atoms in [1BNA](https://www.rcsb.org/structure/1BNA).

The plant illustrations and lower-resolution originals were enlarged with [Upscayl](https://github.com/upscayl/upscayl).

| Part | License |
|---|---|
| Pictures and their JSON files, in `wallpapers/` | [CC0 1.0](LICENSES/CC0-1.0.txt): use them for anything, without asking and without credit |
| Code and other texts | [Apache-2.0](LICENSE) |
| [GitHub badge](https://github.com/Kunzisoft/Github-badge) by @flocke | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| [Obtainium badge](https://github.com/ImranR98/Obtainium/tree/main/assets/graphics) | [GPL-3.0](https://github.com/ImranR98/Obtainium/blob/main/LICENSE.txt), from the Obtainium repository |
| [Zapstore badge](https://zapstore.dev/assets) | Zapstore's official badge, padded to the size of the others |
| [Uptodown badge](https://stc.utdstc.com/img/mediakit/download-gio-big.png) | Uptodown's official download badge |
| [Allo](https://github.com/joshpuckett/allo), the font of the site | [OFL 1.1](LICENSES/OFL-1.1-Allo.txt) |
