import { sitemapSectionResponse } from "@/lib/site/sitemap-xml";

/** Regenerated hourly; every API source fails soft so this sitemap never 500s. */
export const revalidate = 3600;

export async function GET() {
  return sitemapSectionResponse("locations");
}
