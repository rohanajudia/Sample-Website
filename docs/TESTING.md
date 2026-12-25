# Test results

Last run: 25 December 2026, in Chromium. `npm test` made 462 checks on 31 pages and 58 internal links, and found 0 problems. The
same suite also passes with the site built for a sub-folder.

## What `npm test` covers

- **Every page at 360, 768, 1280 and 1920 px:** no sideways scrolling, no console errors, no broken images
- **Accessibility:** axe-core rules for WCAG 2.2 A and AA, plus best practice, at 360 and 1280 px
- **Links:** every internal link opens
- **Search data:** one main heading, a title and a description per page, and no page may be indexed
- **Isolation:** no page contains a Google Apps Script address
- **Interactions:** hero, shelf, crop filter, search, both forms, contact links that fill the form in, map, mobile menu
- **Without JavaScript:** the homepage and all 20 products are still shown

## Speed

Phone-sized screen, processor slowed 4×, simulated slow 4G (1.6 Mbps, 150 ms), local server:

| Page | Main content visible | Layout shift | Downloaded |
| --- | --- | --- | --- |
| Homepage | 2.4 s | 0 | 398 KB |
| Products | 1.1 s | 0.002 | 280 KB |
| Product page | 1.1 s | 0 | 164 KB |
| Distributor | 0.6 s | 0 | 118 KB |

A real host will give different figures.

## Not tested

- Safari and Firefox. Only Chromium was available. Page transitions and the 1976 to 2026 reveal are optional extras, and browsers
  without them show the finished state.
- Real phones, and screen readers used by a person.
- Delivery of a real WhatsApp message or email. The links and their text are checked, but nothing was sent.

## Known issue

`npm audit` reports 5 advisories in tools Astro uses while building (`svgo`, `domutils`). They process only this repository's own
files and are not part of the published site. The suggested fix would downgrade Astro, so it was not applied.
