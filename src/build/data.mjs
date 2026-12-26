/**
 * Facts about a page in the form that search engines read (schema.org).
 * Templates only name what the page has:
 *   type: "article"      a guide that is read from top to bottom
 *   tool: true           a free calculator
 *   questions: [{q, a}]  questions that are answered on the page
 *   items: [[name, path]] the pages that a list page leads to
 *   service: {name, description}
 */
const schema = (type, rest) => ({ "@context": "https://schema.org", "@type": type, ...rest });

export const organisation = ({ config }) => ({
  "@type": "Organization", "@id": `${config.origin}/#organization`, name: config.name, url: `${config.origin}/`, logo: `${config.origin}/icon-512.png`,
  ...(Object.values(config.social).some(Boolean) ? { sameAs: Object.values(config.social).filter(Boolean) } : {}),
});

export function pageData(ctx, page, address, picture) {
  const { config, locale, t } = ctx, maker = organisation(ctx), full = (path) => config.origin + ctx.url(path), out = [];
  if (page.path === "/") out.push(schema("WebSite", { "@id": `${config.origin}/#website`, name: config.name, url: address, inLanguage: locale, description: page.description, publisher: maker }));
  if (page.crumbs) out.push(schema("BreadcrumbList", { itemListElement: [[t("nav.home"), "/"], ...page.crumbs].map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, ...(path ? { item: full(path) } : {}) })) }));
  if (page.type === "article") out.push(schema("Article", { headline: page.title, description: page.description, image: [picture], inLanguage: locale, mainEntityOfPage: address, datePublished: config.published, dateModified: config.updated, author: maker, publisher: maker }));
  if (page.tool) out.push(schema("WebApplication", { name: page.title, url: address, description: page.description, inLanguage: locale, applicationCategory: "LifestyleApplication", operatingSystem: "Any", isAccessibleForFree: true, offers: { "@type": "Offer", price: 0, priceCurrency: "INR" }, publisher: maker }));
  if (page.service) out.push(schema("Service", { name: page.service.name, description: page.service.description, url: address, provider: maker }));
  if (page.items?.length) out.push(schema("ItemList", { name: page.title, numberOfItems: page.items.length, itemListElement: page.items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, url: full(path) })) }));
  if (page.questions?.length) out.push(schema("FAQPage", { mainEntity: page.questions.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }));
  return out;
}
