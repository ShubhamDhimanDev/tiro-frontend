import { collectSitemapSection, SITEMAP_SECTIONS, type SitemapEntry, type SitemapSection } from "@/lib/site/sitemap-data";
import { absoluteUrl } from "@/lib/site/url";

const XML_HEADER = '<?xml version="1.0" encoding="UTF-8"?>';
const NAMESPACE = "http://www.sitemaps.org/schemas/sitemap/0.9";

function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

/** Path of a child sitemap, e.g. `/sitemap-products.xml`. */
export function sitemapSectionPath(section: SitemapSection): string {
  return `/sitemap-${section}.xml`;
}

/** The `<sitemapindex>` listing every child sitemap. */
export function sitemapIndexXml(): string {
  const items = SITEMAP_SECTIONS.map((s) => `  <sitemap><loc>${escapeXml(absoluteUrl(sitemapSectionPath(s)))}</loc></sitemap>`);
  return `${XML_HEADER}\n<sitemapindex xmlns="${NAMESPACE}">\n${items.join("\n")}\n</sitemapindex>\n`;
}

/** A `<urlset>` for one section's entries. `lastmod` is written only when it parses as a date. */
export function urlsetXml(entries: SitemapEntry[]): string {
  const items = entries.map((e) => {
    const lastmod = e.lastModified && !Number.isNaN(Date.parse(e.lastModified)) ? `<lastmod>${new Date(e.lastModified).toISOString()}</lastmod>` : "";
    return `  <url><loc>${escapeXml(absoluteUrl(e.path))}</loc>${lastmod}</url>`;
  });
  return `${XML_HEADER}\n<urlset xmlns="${NAMESPACE}">\n${items.join("\n")}\n</urlset>\n`;
}

function xmlResponse(body: string): Response {
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}

export function sitemapIndexResponse(): Response {
  return xmlResponse(sitemapIndexXml());
}

export async function sitemapSectionResponse(section: SitemapSection): Promise<Response> {
  return xmlResponse(urlsetXml(await collectSitemapSection(section)));
}
