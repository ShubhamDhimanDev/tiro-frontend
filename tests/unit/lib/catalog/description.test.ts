import { describe, expect, it } from "vitest";
import {
  cleanDescription,
  descriptionParagraphs,
  fallbackDescription,
  META_DESCRIPTION_MAX,
  productDescriptionParagraphs,
  productMetaDescription,
  truncateText,
} from "@/lib/catalog/description";

const spec = { productName: "Zeta Alventi", size: "205/55 R16", loadIndex: "91", speedRating: "V", runFlat: false };

describe("descriptionParagraphs / cleanDescription", () => {
  it("turns literal backslash-n sequences into paragraph breaks", () => {
    const raw = "Great grip in the wet.\\n\\nQuiet ride.\\nLong life.";
    expect(descriptionParagraphs(raw)).toEqual(["Great grip in the wet.", "Quiet ride.", "Long life."]);
    expect(cleanDescription(raw)).toBe("Great grip in the wet. Quiet ride. Long life.");
    expect(cleanDescription("One.\\r\\nTwo.")).toBe("One. Two.");
  });

  it("strips leftover HTML, decodes entities and collapses whitespace", () => {
    expect(cleanDescription("<p>Tough &amp; quiet</p><p>  Wet   grip&nbsp;tested </p>")).toBe("Tough & quiet Wet grip tested");
    expect(cleanDescription("Line one<br/>Line two<BR>Line three")).toBe("Line one Line two Line three");
  });

  it("returns nothing for empty, null or markup-only input", () => {
    expect(descriptionParagraphs(null)).toEqual([]);
    expect(descriptionParagraphs(undefined)).toEqual([]);
    expect(descriptionParagraphs("  \\n  <br> ")).toEqual([]);
  });
});

describe("truncateText", () => {
  it("leaves short text alone and cuts long text at a word boundary with an ellipsis", () => {
    expect(truncateText("Short text", 50)).toBe("Short text");
    const long = "word ".repeat(60).trim();
    const cut = truncateText(long, 40);
    expect(cut.length).toBeLessThanOrEqual(40);
    expect(cut.endsWith("…")).toBe(true);
    expect(cut).not.toMatch(/wor…$/);
  });
});

describe("product descriptions", () => {
  it("builds a facts-only fallback from the tyre's own specs", () => {
    const text = fallbackDescription(spec);
    expect(text).toContain("Zeta Alventi in size 205/55 R16, load index 91 and speed rating V.");
    expect(text).not.toContain("run-flat");
    expect(fallbackDescription({ ...spec, runFlat: true })).toContain("It is a run-flat tyre.");
    expect(fallbackDescription({ productName: "X", size: "1/2 R3" })).toBe(
      "X in size 1/2 R3. Fitted at your home or work, with balancing, new valves and old-tyre recycling included.",
    );
  });

  it("uses the supplier text when there is some and the fallback when there is none", () => {
    expect(productDescriptionParagraphs("Real text.\\nMore.", spec)).toEqual(["Real text.", "More."]);
    expect(productDescriptionParagraphs("", spec)).toEqual([fallbackDescription(spec)]);
    expect(productDescriptionParagraphs(null, spec)).toEqual([fallbackDescription(spec)]);
  });

  it("keeps the meta description within a search snippet and free of line-break codes", () => {
    const raw = "A very long supplier description about this tyre. \\n".repeat(40);
    const meta = productMetaDescription(raw, spec);
    expect(meta.length).toBeLessThanOrEqual(META_DESCRIPTION_MAX);
    expect(meta).not.toContain("\\n");
    expect(productMetaDescription(null, spec).length).toBeLessThanOrEqual(META_DESCRIPTION_MAX);
  });
});
