import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/catalog/backend", () => ({ catalogBackend: { search: vi.fn(), brands: vi.fn() } }));
vi.mock("@/lib/content/backend", () => ({ contentBackend: { pages: vi.fn() } }));
vi.mock("@/lib/locations/backend", () => ({ locationsBackend: { tree: vi.fn() } }));
vi.mock("@/lib/offers/backend", () => ({ offersBackend: { list: vi.fn() } }));

import { catalogBackend } from "@/lib/catalog/backend";
import { contentBackend } from "@/lib/content/backend";
import { locationsBackend } from "@/lib/locations/backend";
import { offersBackend } from "@/lib/offers/backend";
import { GET as indexRoute } from "@/app/sitemap.xml/route";
import { GET as pagesRoute } from "@/app/sitemap-pages.xml/route";
import { GET as brandsRoute } from "@/app/sitemap-brands.xml/route";
import { GET as locationsRoute } from "@/app/sitemap-locations.xml/route";
import { GET as productsRoute } from "@/app/sitemap-products.xml/route";
import robots from "@/app/robots";
import { SITEMAP_SECTIONS } from "@/lib/site/sitemap-data";
import { urlsetXml } from "@/lib/site/sitemap-xml";
import { FIXTURE_LOCATION_TREE } from "@/lib/locations/fixtures";

/** The `<loc>` paths in a child sitemap response. */
async function pathsOf(route: () => Response | Promise<Response>): Promise<string[]> {
  const xml = await (await route()).text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1].replaceAll("&amp;", "&")).pathname);
}

beforeEach(() => {
  vi.mocked(catalogBackend.search).mockResolvedValue({
    status: 200,
    body: { data: [{ slug: "tyre-a-205-55-r16" }], meta: { current_page: 1, per_page: 100, total: 1, last_page: 1 }, links: {} },
  });
  vi.mocked(catalogBackend.brands).mockResolvedValue({ status: 200, body: { data: [{ slug: "michelin" }] } });
  vi.mocked(contentBackend.pages).mockImplementation(async (params: URLSearchParams) => ({
    status: 200,
    body: {
      data: params.get("type") === "blog_post" ? [{ slug: "post-1", updated_at: "2026-09-01T00:00:00Z", published_at: null }] : [],
      meta: {},
      links: {},
    },
  }));
  vi.mocked(locationsBackend.tree).mockResolvedValue({ status: 200, body: { data: FIXTURE_LOCATION_TREE } });
  vi.mocked(offersBackend.list).mockResolvedValue({
    status: 200,
    body: { data: [{ slug: "four-for-three", ends_at: "2099-01-01", starts_at: "2026-01-01" }] },
  });
});

describe("sitemap index", () => {
  it("is a sitemapindex listing one child sitemap per section as absolute URLs", async () => {
    const response = await indexRoute();
    expect(response.headers.get("content-type")).toMatch(/application\/xml/);
    const xml = await response.text();
    expect(xml).toContain("<sitemapindex");
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(locs.every((u) => u.startsWith("http"))).toBe(true);
    expect(locs.map((u) => new URL(u).pathname)).toEqual(SITEMAP_SECTIONS.map((s) => `/sitemap-${s}.xml`));
    expect(locs.map((u) => new URL(u).pathname)).toEqual(["/sitemap-pages.xml", "/sitemap-brands.xml", "/sitemap-locations.xml", "/sitemap-products.xml"]);
  });
});

describe("child sitemaps", () => {
  it("pages: static pages, offers and content, but no brands, locations or tyres", async () => {
    const paths = await pathsOf(pagesRoute);
    for (const p of ["/", "/tyres", "/deals", "/contact", "/deals/four-for-three", "/blog/post-1"]) expect(paths).toContain(p);
    expect(paths.some((p) => p.startsWith("/brands") || p.startsWith("/locations"))).toBe(false);
    expect(paths).not.toContain("/tyres/tyre-a-205-55-r16");
  });

  it("brands: the brands index and every brand", async () => {
    expect(await pathsOf(brandsRoute)).toEqual(["/brands", "/brands/michelin"]);
  });

  it("locations: the locations index, states and cities, with no suburb pages", async () => {
    const paths = await pathsOf(locationsRoute);
    for (const p of ["/locations", "/locations/vic", "/locations/vic/melbourne"]) expect(paths).toContain(p);
    expect(paths.filter((p) => p.split("/").length > 4)).toEqual([]);
  });

  it("products: every tyre page", async () => {
    expect(await pathsOf(productsRoute)).toEqual(["/tyres/tyre-a-205-55-r16"]);
  });

  it("never lists transactional or personal routes, and never repeats a URL", async () => {
    const all = (await Promise.all([pagesRoute, brandsRoute, locationsRoute, productsRoute].map(pathsOf))).flat();
    for (const p of all) expect(p).not.toMatch(/^\/(account|cart|checkout|booking|orders|login|register|api)/);
    expect(new Set(all).size).toBe(all.length);
  });

  it("still returns the static URLs when every API is down", async () => {
    vi.mocked(catalogBackend.search).mockResolvedValue({ status: 503, body: {} });
    vi.mocked(catalogBackend.brands).mockResolvedValue({ status: 503, body: {} });
    vi.mocked(contentBackend.pages).mockResolvedValue({ status: 503, body: {} });
    vi.mocked(locationsBackend.tree).mockResolvedValue({ status: 503, body: {} });
    vi.mocked(offersBackend.list).mockResolvedValue({ status: 503, body: {} });
    expect(await pathsOf(pagesRoute)).toContain("/");
    expect(await pathsOf(brandsRoute)).toContain("/brands");
    expect(await pathsOf(locationsRoute)).toContain("/locations");
    expect(await pathsOf(productsRoute)).toEqual([]);
  });
});

describe("urlsetXml", () => {
  it("escapes URLs and writes lastmod only for real dates", () => {
    const xml = urlsetXml([
      { path: "/a?x=1&y=2", lastModified: "2026-09-01T00:00:00Z" },
      { path: "/b", lastModified: "not a date" },
      { path: "/c" },
    ]);
    expect(xml).toContain("/a?x=1&amp;y=2</loc><lastmod>2026-09-01T00:00:00.000Z</lastmod>");
    expect(xml).toContain("/b</loc></url>");
    expect(xml).toContain("/c</loc></url>");
    expect(xml.match(/<lastmod>/g)).toHaveLength(1);
  });
});

describe("robots", () => {
  it("allows the site, blocks private routes, points at the sitemap index and has no Host line", () => {
    const r = robots();
    const rule = Array.isArray(r.rules) ? r.rules[0] : r.rules;
    expect(rule.allow).toBe("/");
    expect(rule.disallow).toEqual(expect.arrayContaining(["/account", "/cart", "/checkout", "/booking", "/orders/", "/login", "/register", "/password-reset", "/dev/", "/price-guarantee-claims", "/api/"]));
    expect(r.sitemap).toMatch(/\/sitemap\.xml$/);
    expect(r.host).toBeUndefined();
  });
});
