# Mitsuki Crop Energy: sample website

An independent redesign of the Mitsuki website, built from scratch for design review.

> **This is not the live site.** It shares no code, hosting, database or form backend with
> [mitsukicrop.in](https://mitsukicrop.in/). Work happens on the `mitsuki-redesign` branch, and search engines are told
> to ignore every page.

![Homepage on a desktop](docs/screenshots/home-desktop.webp)

| Products | Product page | Mobile |
| --- | --- | --- |
| ![Products page](docs/screenshots/products-desktop.webp) | ![Product page](docs/screenshots/product-desktop.webp) | ![Homepage on a phone](docs/screenshots/home-mobile.webp) |

## Run it

You need [Node.js](https://nodejs.org/) 22 or newer.

```bash
git clone -b mitsuki-redesign https://github.com/rohanajudia/Sample-Website.git
cd Sample-Website
npm install
npm run dev        # http://localhost:4321
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts a local server that reloads as you edit |
| `npm run build` | Writes the finished site to `dist/` (the first build converts photos and takes about a minute) |
| `npm run preview` | Serves `dist/` locally |
| `npm run check` | Checks types |
| `npm test` | Tests the built site in Chromium; run `npm run build` first, and `npx playwright install chromium` once |

## Pages

| Address | Page |
| --- | --- |
| `/` | Homepage with the hundred-row field |
| `/products/` | All 20 products, with crop filter and search |
| `/products/<name>/` | One page per product |
| `/about/` | Family story, mission, what the company does |
| `/distributor/` | Distributor application |
| `/contact/` | Enquiry form, contact details, map |
| `/notes/` | Four practical guides |
| `/privacy/`, `404` | Privacy, page not found |

## Edit the content

| To change | Edit |
| --- | --- |
| Address, phone, email, menu | `src/data/site.ts` |
| Products | `src/data/products.ts` |
| Crop groups | `src/data/crops.ts` |
| Photograph descriptions | `src/data/photos.ts` (files in `src/assets/photos`) |
| Guides | `src/content/notes/*.md` |
| Colours, type, spacing | `src/styles/global.css` |

**Add a pack photograph:** save a cut-out with a transparent background in `src/assets/packs/`, then add
`pack: { file, ground, ink }` to the product. It moves from the "Also for" list to a full tile by itself.

## Forms

The forms check every field. An Indian mobile number stops at 10 digits, a pasted `+91` is removed, and email is required.

By default nothing is sent to a server. The visitor reviews their enquiry, then sends it by WhatsApp or email.
**Those buttons open Mitsuki's real WhatsApp number and email address**, so do not press send while testing.

To use a form service, set `PUBLIC_FORM_ENDPOINT` (see `.env.example`). It receives JSON:
`{ "form": "...", "fields": { "Full name": "..." } }`. Do not use the live site's Google Apps Script address, because test
enquiries would land in the production sheet.

## Publish a preview

Every push to `main` builds the site and publishes it to <https://rohanajudia.github.io/Sample-Website/>
(see `.github/workflows/pages.yml`).

Switch it on once: **Settings > Pages > Build and deployment > Source: GitHub Actions**. Then open
**Actions > Publish sample site > Run workflow**.

The address is public, but search engines are told to ignore it. `dist/` is plain files, so any other static host works too.

## Technology

[Astro 7](https://astro.build/) with TypeScript and plain CSS. There is no UI framework, no database and no tracking.
Pages are static HTML, and small scripts add the hero field, product filter, shelf, menu and forms. Without JavaScript,
every page and product can still be read.

## More

- [Design decisions](docs/DESIGN.md)
- [Facts, sources and gaps to fill](docs/CONTENT-STATUS.md)
- [Image credits](docs/IMAGE-CREDITS.md)
- [Test results](docs/TESTING.md)
