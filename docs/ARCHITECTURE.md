# How the website works

## The short version

```
src/content  (words, JSON, one folder per language)  \
src/build    (page templates)                         \
src/scripts  (browser code and calculation engines)    >  node build.mjs  >  dist/  >  Cloudflare Pages
src/styles   (CSS)                                    /
src/images   (photographs)                           /
src/art      (cut-out pictures for scripts)         /
functions/   (requests, and files of older versions) -------------------------------------^
```

The way of one visit:

```
visitor's phone                              Cloudflare
---------------                              ----------
1. opens /panchangam            ------->     finished HTML from the nearest city
2. styles, fonts, first photo   ------->     files that never change (kept for a year)
3. page can be read             (about 1 to 2 seconds on a slow phone)
4. script asks for a festival year
   -> background worker on the phone calculates it, nothing is sent
5. visitor scrolls              ------->     photographs and cut-out pictures, only the ones that come near
6. request form (when open)     ------->     functions/api/enquiry.js  ->  D1 database
```

Three ideas carry the design:

1. **Pages are finished before anybody asks for them.** Text, dates and hours stand in the HTML, so a page shows at once on a slow phone, works without JavaScript and can be read by search engines.
2. **Calculations run on the visitor's phone.** The Panchangam, the Kundali and the muhurtham finder need no server. Birth details never leave the phone, and a thousand visitors cost the same as one.
3. **Nothing pretends.** A service that is not ready says "Coming soon". The request form opens only when a database is connected.

## The build

`build.mjs` does five things:

1. It copies the photographs under names that contain a hash of their content. A changed picture gets a new address, so browsers may keep every picture for a year.
2. It joins the styles into one file and puts styles, scripts, fonts, cut-out pictures, places and the words of the tools into one folder, `/a/<version>/`. The version changes when anything in it changes.
3. It loads the calculation engines (the same files that the browser uses) and builds every page. A page is a plain object: address, title, description, body and a few facts for search engines.
4. It writes the files that search engines, phones and Cloudflare read: site map, robots file, redirects, headers, web app manifest and the list of pages a browser may load ahead.
5. It names photographs and share pictures that are still missing.

The build also calculates today's Panchangam and writes it into the pages, so the numbers can be read before any script runs. A script corrects them when the visitor's day or town is another one.

| File | Task |
| --- | --- |
| `src/build/context.mjs` | loads the words, finds the photographs of a subject, builds addresses |
| `src/build/html.mjs` | makes HTML and escapes every value |
| `src/build/parts.mjs` | small pieces that many pages share: photograph, button, breadcrumb, questions |
| `src/build/layout.mjs` | head, menu and foot of every page |
| `src/build/data.mjs` | structured data for search engines |
| `src/build/pages/*.mjs` | one file per group of pages |
| `src/build/good-days.mjs` | the first-choice days of a year, for the wedding dates page |

## The engines (`src/scripts/astro`)

`core.js` stands on Astronomy Engine and gives the places of the Sun, the Moon and the planets, sunrise, sunset and the lagna for any place. Everything else is built on it:

| File | Gives |
| --- | --- |
| `panchangam.js` | tithi, nakshatram, yogam, karanam, Rahu Kalam, Varjyam, Durmuhurtham, lunar month and year |
| `calendar.js` | festivals and fasts of a year, by the usual rules for which day is kept |
| `festival-times.js` | the hours of a festival day |
| `muhurtham.js` | good days and hours for eleven occasions |
| `kundali.js`, `vargas.js`, `dasha.js`, `yogas.js`, `doshas.js`, `gems.js` | the birth chart and what is read from it |
| `matching.js` | the 36 points and the Manglik check |
| `rashifal.js`, `reminders.js` | the day for a rashi, yearly family dates |

The rules we follow are written for visitors on `/how-we-calculate`. The tests compare positions with the Swiss Ephemeris and festival dates with printed calendars. Where families and regions differ, the pages say so.

Engines hold no words. They return numbers and keys such as `tithi: 11`, and the page looks up the word in `src/content/<language>/`. That is why a new language needs no new code.

## In the browser

Every script is a plain ES module, loaded only on the pages that need it. There is no framework. `src/scripts/lib/dom.js` holds a small helper that builds elements, and `src/scripts/lib/app.js` holds dates, times, words and storage.

- Long calculations (a year of festivals, a month of days) run in a background worker, `src/scripts/astro/worker.js`. A page asks through `work("festivals", year, place)` in `lib/background.js`. A browser without module workers does the same work on the page, in small steps.
- Movement (lamp flames, bell, garland, sky) stops for visitors who ask their phone for less motion, and rests when it is out of view.
- What a visitor saves (family dates, japa count, the last birth details) stays in that browser and can be removed there.

## Loading

The first screen of the home page needs about 450 KB. Everything else waits until it is needed. These rules keep it that way:

| Rule | Where |
| --- | --- |
| A photograph has three sizes, a fixed shape and its own average colour, so the place is never empty and never jumps | `parts.mjs`, `images.json` |
| Only the first photograph of a page loads at once, all others when they come near | `photo()` in `parts.mjs` |
| The garland, the sky and the chart start shortly before they come into view | `whenNear()` in `lib/dom.js` |
| Cut-out pictures lie on one sheet per kind, so ten leaves are one file | `src/art`, `lib/art.js` |
| Phones get a smaller night sky | `home.css` |
| The lower half of the home page is not laid out before it is needed | `content-visibility` in `home.css` |
| Files with a hash or a version in their address may be kept for a year; pages are asked for again | `site-files.mjs` |

### Placeholders (skeletons)

A box that a script fills shows the shape of what is coming: seven moons for the week, a grid for the month, fields for a form, leaves for the garland. All of them are in `src/styles/skeleton.css`, and no script is needed for them:

- The rule ends with `:empty`, so the placeholder is gone as soon as the first part stands in the box.
- The box has a `min-height`, so the page below does not move.
- Without JavaScript there is no placeholder, because nothing would follow. The page shows its plain version there.
- For a new box: add its `data-` name to the lists at the top of the file and, when the usual lines do not fit, give it a `--shape`.

## Phones first

Every page is measured at 320, 360, 390, 768 and 1024 pixels: nothing may scroll sideways, no text may be cut, and everything that can be tapped is at least 32 pixels high, most of it 44. Two habits prevent most faults: grid columns are written as `minmax(0, 1fr)`, so a long name cannot push the page wide, and tables stand in a box with the class `scroll`.

## Failure and growth

| When | Then |
| --- | --- |
| a script fails or is blocked | text, dates, lists and links are already in the page |
| the database is not connected | the request form says "Opens soon" and sends nothing |
| many people come at once, for example on Ugadi | they get finished files from Cloudflare; the calculations run on their own phones |
| a page of an older version is still open, or a release is only half way round the world | `functions/a` gives the same file from the version that is live; normal requests never touch it (`dist/_routes.json`) |
| a release has a fault | Cloudflare Pages keeps every older release and can bring it back with one click |
| a second language comes | a new folder in `src/content`, one more entry in `locales` in `src/site.config.mjs` |

## Safety

- The headers in `src/build/site-files.mjs` allow scripts, styles, fonts and pictures only from our own site. No inline script and no `style` attribute is used.
- `functions/api/enquiry.js` checks and shortens every field, accepts requests only from our own pages, stops floods, and never stores an internet address.
- No secrets belong in this repository. It is public.
- Birth details never leave the phone. The address bar never carries them either: they go from page to page in the tab's own storage.

## Pages that need a decision when they change

- **Titles and descriptions** are written for search results: up to about 60 and 160 letters.
- **Dates in descriptions** are filled in while the site is built, so they cannot get old by hand.
- **Addresses** stay as they are. If one must change, add the old one to `redirects` in `src/build/site-files.mjs`.
