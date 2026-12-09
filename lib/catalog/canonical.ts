import { hasFilterParams, isKnownTyreType } from "@/lib/catalog/filters";
import { isBrowseRequest, isSearchRequest, isStaggeredSearch } from "@/lib/catalog/search-params";

const SIZE_FIELDS = ["width", "profile", "rim_diameter"] as const;
const STAGGERED_SIZE_FIELDS = ["front_width", "front_profile", "front_rim_diameter", "rear_width", "rear_profile", "rear_rim_diameter"] as const;

/** A page number worth putting in a URL: whole numbers above 1 (page 1 is the plain URL). */
function pageAfterFirst(value: string | undefined): string | null {
  if (!value || !/^\d+$/.test(value)) return null;
  return Number(value) > 1 ? String(Number(value)) : null;
}

/**
 * The one URL search engines should index for a `/tyres` request.
 *
 * - No size and no filters (the hub, or a URL with only tracking params): `/tyres`.
 * - A size search: the size itself, `/tyres?width=205&profile=55&rim_diameter=16`, with the page
 *   number kept for page 2 and beyond so each results page is its own canonical.
 * - A size search with filters or sort (brand, type, price, `sort`, `per_page` ...): the plain size page,
 *   because those views are re-orderings or subsets of it.
 * - A filter-only browse: the brand or type landing page when exactly one of those is set, otherwise `/tyres`.
 */
export function tyresCanonicalPath(values: Record<string, string | undefined>): string {
  if (isSearchRequest(values)) {
    const params = new URLSearchParams();
    const filtered = hasFilterParams(values);
    if (isStaggeredSearch(values)) {
      params.set("staggered", "true");
      for (const field of STAGGERED_SIZE_FIELDS) if (values[field]) params.set(field, values[field]);
      if (!filtered) {
        const front = pageAfterFirst(values.front_page);
        const rear = pageAfterFirst(values.rear_page);
        if (front) params.set("front_page", front);
        if (rear) params.set("rear_page", rear);
      }
    } else {
      for (const field of SIZE_FIELDS) if (values[field]) params.set(field, values[field]);
      const page = filtered ? null : pageAfterFirst(values.page);
      if (page) params.set("page", page);
    }
    return `/tyres?${params.toString()}`;
  }

  if (isBrowseRequest(values)) {
    const { brand, category, tyre_type: type } = values;
    if (brand && !category && !type && /^[a-z0-9-]+$/.test(brand)) return `/brands/${brand}`;
    if (type && !brand && !category && isKnownTyreType(type)) return `/tyres/type/${type}`;
  }
  return "/tyres";
}
