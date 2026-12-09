import { catalogBackend } from "@/lib/catalog/backend";
import type { BrandsResponse, Paginator, TyreListItem } from "@/lib/catalog/types";
import { contentBackend } from "@/lib/content/backend";
import { brandListTag, contentTypeListingTag } from "@/lib/content/tags";
import type { ContentPageSummary, ContentPagesResponse, ContentPageType } from "@/lib/content/types";
import { cityHref, loadLocationTree } from "@/lib/locations/helpers";
import { loadOffers } from "@/lib/offers/load";
import { SERVICE_CONTENT } from "@/lib/site/services";
import { INFO_PAGES } from "@/lib/site/info-pages";

/** `lastModified` is only set when the source knows it. Google ignores `priority` and `changefreq`, so they are not emitted. */
export type SitemapEntry = { path: string; lastModified?: string };

/**
 * The sitemap is a sitemap index (`/sitemap.xml`) pointing at one child per section, each served at
 * `/sitemap-{section}.xml`. Splitting by section keeps every file small and lets Search Console report
 * coverage per kind of page.
 */
export const SITEMAP_SECTIONS = ["pages", "brands", "locations", "products"] as const;
export type SitemapSection = (typeof SITEMAP_SECTIONS)[number];

/** Indexable static routes. Account, cart, checkout, booking and order pages are deliberately absent. */
const STATIC_PAGE_PATHS: string[] = [
  "/",
  "/tyres",
  "/tyres/type",
  "/tyres/latest-releases",
  "/services",
  "/fleet",
  "/deals",
  "/contact",
  "/blog",
  "/guides",
  "/faq",
  "/help",
  "/reviews",
  ...Object.values(INFO_PAGES).map(({ path }) => path),
  ...SERVICE_CONTENT.filter((s) => s.slug !== "fleet").map((s) => `/services/${s.slug}`),
];

async function contentEntries(type: ContentPageType, prefix: string): Promise<SitemapEntry[]> {
  const result = await contentBackend.pages(new URLSearchParams({ type, per_page: "100" }), {
    next: { revalidate: 3600, tags: [contentTypeListingTag(type)] },
  });
  if (result.status !== 200) return [];
  return ((result.body as ContentPagesResponse).data as ContentPageSummary[]).map((p) => ({
    path: `${prefix}/${p.slug}`,
    lastModified: p.updated_at ?? p.published_at ?? undefined,
  }));
}

async function tyreEntries(): Promise<SitemapEntry[]> {
  const out: SitemapEntry[] = [];
  for (let page = 1; page <= 30; page++) {
    const result = await catalogBackend.search(new URLSearchParams({ page: String(page), per_page: "100" }), {
      next: { revalidate: 3600 },
    });
    if (result.status !== 200) break;
    const body = result.body as Paginator<TyreListItem>;
    if (!Array.isArray(body.data)) break;
    for (const t of body.data) out.push({ path: `/tyres/${t.slug}` });
    if (!body.meta || page >= body.meta.last_page) break;
  }
  return out;
}

async function brandEntries(): Promise<SitemapEntry[]> {
  const result = await catalogBackend.brands({ next: { revalidate: 3600, tags: [brandListTag()] } });
  const brands = result.status === 200 ? ((result.body as BrandsResponse).data ?? []) : [];
  return [{ path: "/brands" }, ...brands.map((b) => ({ path: `/brands/${b.slug}` }))];
}

async function locationEntries(): Promise<SitemapEntry[]> {
  const tree = await loadLocationTree();
  // Suburb pages canonicalise to their city page, so they are not listed.
  return [
    { path: "/locations" },
    ...tree.flatMap((s) => [{ path: `/locations/${s.slug}` }, ...s.cities.map((c) => ({ path: cityHref(s.slug, c.slug) }))]),
    ...(await contentEntries("location_page", "/locations")),
  ];
}

async function pageEntries(): Promise<SitemapEntry[]> {
  const [offers, blog, guides, pages, promos] = await Promise.all([
    loadOffers(),
    contentEntries("blog_post", "/blog"),
    contentEntries("guide", "/guides"),
    contentEntries("page", "/pages"),
    contentEntries("promo_landing", "/promotions"),
  ]);
  return [
    ...STATIC_PAGE_PATHS.map((path) => ({ path })),
    ...offers.map((o) => ({ path: `/deals/${o.slug}`, lastModified: o.starts_at })),
    ...blog,
    ...guides,
    ...pages,
    ...promos,
  ];
}

const LOADERS: Record<SitemapSection, () => Promise<SitemapEntry[]>> = {
  pages: pageEntries,
  brands: brandEntries,
  locations: locationEntries,
  products: tyreEntries,
};

function dedupe(entries: SitemapEntry[]): SitemapEntry[] {
  const seen = new Set<string>();
  return entries.filter((e) => (seen.has(e.path) ? false : (seen.add(e.path), true)));
}

/** Every indexable URL in one section. Each API source fails soft, so a section is never an error, at worst shorter. */
export async function collectSitemapSection(section: SitemapSection): Promise<SitemapEntry[]> {
  return dedupe(await LOADERS[section]());
}
