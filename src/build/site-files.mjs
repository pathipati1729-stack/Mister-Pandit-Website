/** Plain-text files in the root of the site. */

/** Every page with its photographs. `lastmod` is honest: pages with dates change with each build, the others when their texts change. */
export function sitemap(config, pages, today) {
  const shown = pages.filter((p) => !p.noindex), byPath = Map.groupBy(shown, (p) => p.path);
  const url = (p) => {
    const others = byPath.get(p.path);
    const alt = others.length > 1 ? others.map((o) => `<xhtml:link rel="alternate" hreflang="${o.locale}" href="${config.origin}${o.url}"/>`).join("") : "";
    const pictures = p.pictures.map((x) => `<image:image><image:loc>${config.origin}${x}</image:loc></image:image>`).join("");
    return `<url><loc>${config.origin}${p.url}</loc><lastmod>${p.fresh && today > config.updated ? today : config.updated}</lastmod>${alt}${pictures}</url>`;
  };
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${shown.map(url).join("\n")}\n</urlset>\n`;
}
export const robots = (config) => `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${config.origin}/sitemap.xml\n`;

export const manifest = (config) => JSON.stringify({
  name: config.name, short_name: config.name, description: "Pujas, Panchangam and Kundali for Telugu families",
  start_url: "/", display: "standalone", background_color: "#ffffff", theme_color: "#172554", lang: "en",
  icons: [
    { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
    { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
}, null, 2);

export const headers = () => `/*
  Content-Security-Policy: default-src 'self'; base-uri 'self'; connect-src 'self'; font-src 'self'; form-action 'self'; frame-ancestors 'none'; img-src 'self' data: blob:; manifest-src 'self'; object-src 'none'; script-src 'self'; style-src 'self'
  Permissions-Policy: camera=(), geolocation=(self), microphone=()
  Referrer-Policy: strict-origin-when-cross-origin
  Strict-Transport-Security: max-age=31536000
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Speculation-Rules: "/speculation.json"

/speculation.json
  Content-Type: application/speculationrules+json

/a/*
  Cache-Control: public, max-age=31536000, immutable

/images/*
  Cache-Control: public, max-age=31536000, immutable

https://:project.pages.dev/*
  X-Robots-Tag: noindex

https://:branch.:project.pages.dev/*
  X-Robots-Tag: noindex
`;

/** The browser may fetch a page of this site when the pointer rests on its link, so that it opens at once. */
export const speculation = () => JSON.stringify({ prefetch: [{ where: { and: [{ href_matches: "/*" }, { not: { href_matches: "/api/*" } }, { not: { selector_matches: "[rel~=nofollow]" } }] }, eagerness: "moderate" }] });

export const redirects = (config) => `/home / 301
/faq /ask 301
/blog /guides 301
/blog/* /guides 301
/matching /kundali/matching 301
/panchanga-today /panchangam 301
/panchangam/festivals /festivals 301
/calendar /panchangam/calendar 301
/telugu-calendar /telugu-calendar/${config.calendarYears.at(-1)} 302
/rahu-kalam /panchangam/rahu-kalam 301
/nakshatra /nakshatram 301
/book-pandit /services/pandit-booking 301
/for-purohits /for-pandits 301
/refund /cancellation 301
`;
