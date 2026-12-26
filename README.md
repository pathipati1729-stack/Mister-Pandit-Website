# misterpandit.com

The public website of Mister Pandit: puja guides, Telugu Panchangam and calendar, festivals, muhurtham finder, Kundali, matching, birth stars and other free tools for Telugu families.

It is a static site. One script turns the words, templates and photographs in `src/` into finished pages in `dist/`. There are no packages to install and nothing is loaded from other websites.

## Work on it

You need Node.js 22 or newer.

```powershell
node build.mjs
```

```powershell
node tools/dev-server.mjs
```

Then open <http://localhost:4173>. After a change, run the first command again and reload the page.

Before every pull request:

```powershell
node --test
```

```powershell
node tools/check-site.mjs
```

```powershell
node tools/check-words.mjs
```

The first one tests the calendar and Kundali calculations and the request form. The second one reads all finished pages and reports dead links, missing titles, headings in a wrong order, pictures without a description and other faults. The third one looks for words we do not use.

## Where things are

| I want to change | Look in |
| --- | --- |
| The words of a page | `src/content/en/*.json` |
| The order and shape of a page | `src/build/pages/*.mjs` |
| Colours, letters, spaces | `src/styles/*.css` |
| What happens on a click | `src/scripts/pages/*.js` |
| Panchangam, Kundali and muhurtham rules | `src/scripts/astro/*.js` |
| Photographs | `src/images/`, one name in up to three sizes, listed in `images.json` |
| Which photograph leads a subject | `src/images/lead.json` |
| Languages, years, contact details, store links | `src/site.config.mjs` |

[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) explains how the parts work together and why.

## Going live

Cloudflare Pages watches this repository. Every push to `main` builds the site and puts it on misterpandit.com within a minute or two. Every other branch gets its own preview address, which search engines are told to ignore.

| Setting in Cloudflare Pages | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | None |
| Build command | `node build.mjs` |
| Build output directory | `dist` |

After a release with new or changed pages, tell the search engines that accept such a message (Bing, Yandex and others):

```powershell
node tools/tell-search-engines.mjs
```

## Things to do now and then

- **Every month or so:** build and publish again, even without changes. Lists such as "the next festival" are written into the pages while they are built. The browser corrects them for visitors, but search engines like a fresh page.
- **Every autumn:** add the next year to `calendarYears` and `festivalYears` in `src/site.config.mjs`. The wall calendar, the festival list and the wedding dates of that year are then made by themselves.
- **A new language:** put its JSON files in `src/content/<language>/`, add it to `locales`, and let a native reader read every page first.

## Requests from visitors

The puja planner and the contact form send to `functions/api/enquiry.js`. It saves requests only when a D1 database is bound under the name `DB` (the table is in `db/schema.sql`). Until then the pages say that booking opens soon, and nobody can send something that would be lost.

## Licences

The site uses Astronomy Engine (MIT), Lucide and Feather icons (ISC, MIT), four typefaces (SIL Open Font License) and place names from GeoNames (CC BY 4.0). The full notices are in `src/static/licences.txt` and are published with the site.
