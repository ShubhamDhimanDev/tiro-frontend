import { describe, expect, it } from "vitest";
import { HOURS_LINE, PHONE_DISPLAY, PHONE_E164, PHONE_HREF, phoneToE164, phoneToTel, SOCIAL_LINKS, SOCIAL_URLS, whatsappHref } from "@/lib/site/config";

describe("site config", () => {
  it("defaults to the confirmed public number in display and tel: form", () => {
    expect(PHONE_DISPLAY).toBe("0434 762 864");
    expect(PHONE_HREF).toBe("tel:+61434762864");
    expect(HOURS_LINE.length).toBeGreaterThan(0);
  });

  it("converts Australian display numbers to E.164 tel links", () => {
    expect(phoneToTel("1300 123 456")).toBe("tel:+611300123456");
    expect(phoneToTel("+61 2 1234 5678")).toBe("tel:+61212345678");
  });

  it("gives structured data the number in international format", () => {
    expect(PHONE_E164).toBe("+61434762864");
    expect(phoneToE164("0434 762 864")).toBe("+61434762864");
    expect(phoneToE164("+61 2 1234 5678")).toBe("+61212345678");
  });

  it("lists the real social profiles, with no placeholder links", () => {
    expect(SOCIAL_URLS).toEqual(["https://www.facebook.com/TIROmobiletyres/", "https://www.instagram.com/tiromobiletyres/"]);
    for (const l of SOCIAL_LINKS) expect(l.href).toMatch(/^https:\/\//);
  });

  it("points WhatsApp at the same number as the call button", () => {
    expect(whatsappHref()).toBe("https://wa.me/61434762864");
    expect(whatsappHref(PHONE_DISPLAY)).toBe(PHONE_HREF.replace("tel:+", "https://wa.me/"));
  });

  it("builds a wa.me link from digits only, reading a leading 0 as Australian", () => {
    expect(whatsappHref("0412 345 678")).toBe("https://wa.me/61412345678");
    expect(whatsappHref("+61 412 345 678")).toBe("https://wa.me/61412345678");
    expect(whatsappHref("61412345678")).toBe("https://wa.me/61412345678");
  });
});
