import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * There is no CI, so this is the guard that stops a new indexable page shipping without a canonical.
 * A page passes when it builds its metadata with `pageMetadata()` (which sets the canonical), sets
 * `alternates.canonical` itself, or is kept out of the index with `robots: { index: false }`.
 * Account, API and dev routes are private and covered by their own `noindex` / robots rules.
 */
const APP_DIR = path.resolve(__dirname, "../../../../app");
const PRIVATE_PREFIXES = ["account", "api", "dev"];

function pageFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return pageFiles(full);
    return name === "page.tsx" ? [full] : [];
  });
}

describe("canonical coverage", () => {
  const files = pageFiles(APP_DIR).filter((file) => {
    const first = path.relative(APP_DIR, file).split(path.sep)[0];
    return !PRIVATE_PREFIXES.includes(first);
  });

  it("finds the public pages", () => {
    expect(files.length).toBeGreaterThan(30);
  });

  it.each(files.map((f) => [path.relative(APP_DIR, f).replaceAll("\\", "/"), f]))("%s has a canonical or is noindex", (_name, file) => {
    const source = readFileSync(file, "utf8");
    const hasCanonical = /pageMetadata\(|canonical:/.test(source);
    const isNoindex = /index:\s*false/.test(source);
    expect(hasCanonical || isNoindex).toBe(true);
  });
});
