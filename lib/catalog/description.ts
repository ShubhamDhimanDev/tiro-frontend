/**
 * Product description text. The catalogue's descriptions came from supplier
 * exports, so they can hold literal `\n` / `\r\n` escape sequences, leftover
 * HTML, runs of whitespace, and be very long or empty. Everything shown to
 * people or crawlers (page copy, meta description, JSON-LD) goes through here.
 */

/** Meta descriptions over about 160 characters are cut off in search results. */
export const META_DESCRIPTION_MAX = 155;

/** Plain-text paragraphs from a raw description. Empty array when there is nothing usable. */
export function descriptionParagraphs(raw: string | null | undefined): string[] {
  if (!raw) return [];
  const text = raw
    // Supplier exports store line breaks as the two characters backslash + n.
    .replace(/\\r\\n|\\n|\\r/g, "\n")
    .replace(/<\s*br\s*\/?\s*>|<\/\s*(p|div|li|h[1-6])\s*>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\r\n?/g, "\n");
  return text
    .split(/\n+/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

/** One-line version of a description, with no line breaks. */
export function cleanDescription(raw: string | null | undefined): string {
  return descriptionParagraphs(raw).join(" ");
}

/** Shortens to `max` characters at a word boundary, adding an ellipsis only when something was cut. */
export function truncateText(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  const base = lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut;
  return `${base.replace(/[\s,.;:–-]+$/, "")}…`;
}

type SpecInput = {
  productName: string;
  size: string;
  loadIndex?: string | number | null;
  speedRating?: string | null;
  runFlat?: boolean;
};

/** Facts-only description for a tyre with no supplier text (built from its own specs, nothing invented). */
export function fallbackDescription({ productName, size, loadIndex, speedRating, runFlat }: SpecInput): string {
  const specs = [
    loadIndex !== null && loadIndex !== undefined && loadIndex !== "" ? `load index ${loadIndex}` : null,
    speedRating ? `speed rating ${speedRating}` : null,
  ].filter(Boolean);
  const specText = specs.length > 0 ? `, ${specs.join(" and ")}` : "";
  const runFlatText = runFlat ? " It is a run-flat tyre." : "";
  return `${productName} in size ${size}${specText}.${runFlatText} Fitted at your home or work, with balancing, new valves and old-tyre recycling included.`;
}

/** The description paragraphs to show: the cleaned supplier text, or the specs-based fallback when there is none. */
export function productDescriptionParagraphs(raw: string | null | undefined, spec: SpecInput): string[] {
  const paragraphs = descriptionParagraphs(raw);
  return paragraphs.length > 0 ? paragraphs : [fallbackDescription(spec)];
}

/** Meta description for a product page: cleaned, specs-based when empty, and cut to fit a search snippet. */
export function productMetaDescription(raw: string | null | undefined, spec: SpecInput): string {
  const cleaned = cleanDescription(raw);
  return truncateText(cleaned || fallbackDescription(spec), META_DESCRIPTION_MAX);
}
