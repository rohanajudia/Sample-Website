# Design decisions

## The idea: a hundred rows

The numbers on a fertilizer pack are percentages by weight. So a hundred crop rows can stand for a whole pack:
19:19:19 is 19 rows of nitrogen, 19 of phosphate, 19 of potash, and 43 of everything else.

That one device joins the pack, the field and the data. It appears as:

- **the homepage hero**, where a real aerial photograph is cut into 100 rows that regrow for each pack
- **every product with an N:P:K figure**, as a strip on its tile and a chart on its page
- **the family story**, where one field is cut into 50 rows, one per year from 1976 to 2026
- the browser icon and the blank label used when a pack photograph is missing

It explains quality without claiming anything the pack does not say.

## Words

"Nourishment in every grain" translates the Hindi line already printed on Cham Cham and Lizon packs. The Hindi closes
every page.

## Colour

Most agricultural brands lead with green. Mitsuki's logo is red and blue, so here green comes only from photographs of
real crops.

| Role | Colour |
| --- | --- |
| Ground | Sky `#dce8f1` and white |
| Text | Ink `#121a3f` |
| Action and distributor pages | Mitsuki red `#cb1f2d` |
| Nitrogen, phosphate, potash | `#2b8a3e`, `#cb1f2d`, `#0a7787` |
| Product tiles | One colour per pack, chosen to set it off |

## Type

One family: **Anek**, by the Indian foundry Ek Type. It has matching Latin and Devanagari, and its width can change. Wide and
heavy for headlines, normal for reading, narrow for tight labels. It is self-hosted and reduced to the characters used.
Gujarati is available in the same family if the site is translated.

## Finding a product

- Crop first, because growers think in crops.
- Search ignores punctuation: `191919`, `19 19 19` and `19:19:19` all work. It also searches label text such as "humic".
- The filter is kept in the address, so a filtered list can be shared.
- Photographed products get large tiles. The other 11 are listed plainly and marked as waiting for photographs.

## Mobile

- The main controls sit in a bottom bar, within thumb reach, with WhatsApp always one tap away.
- The hero puts the interactive field ahead of the introduction.
- Crop filters slide sideways, tiles stay two across, and forms run edge to edge.

## What the competitor study suggested

COMPO EXPERT and Yara were studied from their own pages. The websites of ICL, Syngenta and BASF could not be opened from the
build environment, so those three were studied through search results only. Their visual design was not reviewed.

| Seen | Response here |
| --- | --- |
| COMPO EXPERT lists 15 product groups and a separate product finder | One crop choice, with search on the same page |
| Yara's menu also serves investors, careers and industry | Four menu items and one action |
| Syngenta's Canadian site asks for the crop before showing products | Kept, because it matches how growers think |
| Yara and COMPO EXPERT send visitors to country sites | One site for everyone, with four routes: grow, sell, own a brand, trade |

## Technical choices

- **Static pages.** A catalogue of 20 products needs no server, so there is little to attack or maintain.
- **Security policy** in each page allows scripts from this site only. The Google map loads only when asked for.
- **Motion** is short, and switches off for visitors who ask for reduced motion.
