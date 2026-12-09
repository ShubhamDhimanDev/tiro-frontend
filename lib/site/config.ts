/**
 * Single source of truth for public contact details. Header, mobile menu,
 * footer and the contact page all read from here; never hard-code the number
 * in a component.
 *
 * Override per environment with NEXT_PUBLIC_CONTACT_PHONE (display format,
 * e.g. "0434 762 864" or "1300 000 000") and NEXT_PUBLIC_CONTACT_HOURS. The
 * WhatsApp button uses the same number as the phone.
 *
 * The number (0434 762 864) is confirmed by the client. The hours line is still
 * UNCONFIRMED (TODO(client), see docs/redesign/PROGRESS.md open items).
 */
export const SITE_NAME = "Tiro Mobile Tyres";

export const PHONE_DISPLAY = process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim() || "0434 762 864";

/** `tel:` href. Australian numbers: drop the leading 0, prefix +61. */
export function phoneToTel(display: string): string {
  const digits = display.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) return `tel:${digits}`;
  if (digits.startsWith("0")) return `tel:+61${digits.slice(1)}`;
  return `tel:+61${digits}`;
}

export const PHONE_HREF = phoneToTel(PHONE_DISPLAY);

/** International format (`+61434762864`) for structured data, where search engines expect E.164 rather than the display string. */
export function phoneToE164(display: string): string {
  return phoneToTel(display).replace(/^tel:/, "");
}

export const PHONE_E164 = phoneToE164(PHONE_DISPLAY);

/** Opening hours line shown next to the number. Unconfirmed default. */
export const HOURS_LINE = process.env.NEXT_PUBLIC_CONTACT_HOURS?.trim() || "Mon\u2013Sat 7am\u20136pm";

/**
 * `https://wa.me/<digits>` link for the top bar's "Book via WhatsApp" button (international format, no `+`; a leading 0 is
 * read as Australian). WhatsApp uses the same number as the call button, so there is no separate setting: change
 * `PHONE_DISPLAY` and both follow.
 */
export function whatsappHref(number: string = PHONE_DISPLAY): string {
  const digits = number.replace(/\D/g, "");
  return `https://wa.me/${digits.startsWith("0") ? `61${digits.slice(1)}` : digits}`;
}

export const TAGLINE = "Mobile tyre fitting. We come to you.";

/**
 * Official social profiles. Footer icons and the Organization/LocalBusiness
 * `sameAs` markup both read this list, so a profile is added in one place.
 * There is no YouTube channel yet: add `{ label: "YouTube", href }` here (and its
 * icon in `components/layout/site-footer.tsx`) when one exists.
 */
export const SOCIAL_LINKS = [
  { label: "Facebook", href: "https://www.facebook.com/TIROmobiletyres/" },
  { label: "Instagram", href: "https://www.instagram.com/tiromobiletyres/" },
] as const;

export const SOCIAL_URLS: string[] = SOCIAL_LINKS.map((l) => l.href);
