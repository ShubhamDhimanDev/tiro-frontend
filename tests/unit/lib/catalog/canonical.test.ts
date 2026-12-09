import { describe, expect, it } from "vitest";
import { tyresCanonicalPath } from "@/lib/catalog/canonical";

describe("tyresCanonicalPath", () => {
  it("is /tyres for the hub, including URLs with only tracking params", () => {
    expect(tyresCanonicalPath({})).toBe("/tyres");
    expect(tyresCanonicalPath({ utm_source: "ads" })).toBe("/tyres");
  });

  it("is the size itself for a size search", () => {
    expect(tyresCanonicalPath({ width: "205", profile: "55", rim_diameter: "16" })).toBe("/tyres?width=205&profile=55&rim_diameter=16");
  });

  it("drops tracking params and keeps results pages 2+ as their own canonical, page 1 as the plain size URL", () => {
    const size = { width: "205", profile: "55", rim_diameter: "16" };
    expect(tyresCanonicalPath({ ...size, utm_source: "ads" })).toBe("/tyres?width=205&profile=55&rim_diameter=16");
    expect(tyresCanonicalPath({ ...size, page: "1" })).toBe("/tyres?width=205&profile=55&rim_diameter=16");
    expect(tyresCanonicalPath({ ...size, page: "3" })).toBe("/tyres?width=205&profile=55&rim_diameter=16&page=3");
    expect(tyresCanonicalPath({ ...size, page: "abc" })).toBe("/tyres?width=205&profile=55&rim_diameter=16");
  });

  it("points filtered, sorted and per_page variants at the plain size page", () => {
    const size = { width: "205", profile: "55", rim_diameter: "16" };
    expect(tyresCanonicalPath({ ...size, brand: "michelin", page: "2" })).toBe("/tyres?width=205&profile=55&rim_diameter=16");
    expect(tyresCanonicalPath({ ...size, sort: "price_asc" })).toBe("/tyres?width=205&profile=55&rim_diameter=16");
    expect(tyresCanonicalPath({ ...size, per_page: "48" })).toBe("/tyres?width=205&profile=55&rim_diameter=16");
    expect(tyresCanonicalPath({ ...size, price_max: "200" })).toBe("/tyres?width=205&profile=55&rim_diameter=16");
  });

  it("handles staggered searches with independent front and rear pages", () => {
    const staggered = { staggered: "true", front_width: "235", front_profile: "35", front_rim_diameter: "19", rear_width: "265", rear_profile: "30", rear_rim_diameter: "20" };
    const base = "/tyres?staggered=true&front_width=235&front_profile=35&front_rim_diameter=19&rear_width=265&rear_profile=30&rear_rim_diameter=20";
    expect(tyresCanonicalPath(staggered)).toBe(base);
    expect(tyresCanonicalPath({ ...staggered, front_page: "2", rear_page: "1" })).toBe(`${base}&front_page=2`);
    expect(tyresCanonicalPath({ ...staggered, rear_page: "4", brand: "zeta" })).toBe(base);
  });

  it("sends a single-brand or single-type browse to its landing page, anything else to /tyres", () => {
    expect(tyresCanonicalPath({ brand: "bridgestone" })).toBe("/brands/bridgestone");
    expect(tyresCanonicalPath({ tyre_type: "all_terrain" })).toBe("/tyres/type/all_terrain");
    expect(tyresCanonicalPath({ brand: "bridgestone", category: "suv" })).toBe("/tyres");
    expect(tyresCanonicalPath({ brand: "a,b" })).toBe("/tyres");
    expect(tyresCanonicalPath({ tyre_type: "not-a-type" })).toBe("/tyres");
    expect(tyresCanonicalPath({ brand: "../etc" })).toBe("/tyres");
  });
});
