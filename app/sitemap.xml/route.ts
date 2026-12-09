import { sitemapIndexResponse } from "@/lib/site/sitemap-xml";

/** The sitemap index: lists `/sitemap-pages.xml`, `-brands`, `-locations` and `-products`. Static, no data needed. */
export function GET() {
  return sitemapIndexResponse();
}
