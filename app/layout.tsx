import type { Metadata, Viewport } from "next";
import "./globals.css";
import Script from "next/script";
import { Montserrat } from "next/font/google";
import { NavProgress } from "@/components/layout/nav-progress";
import { ToastProvider } from "@/components/ui/toast";
import { MotionProvider } from "@/components/motion/motion-provider";
import { AuthProvider } from "@/components/auth/auth-provider";
import { LocationProvider } from "@/components/location/location-provider";
import { CoverageData } from "@/components/location/coverage-data";
import { LocationAutoPrompt } from "@/components/location/location-auto-prompt";
import { CartProvider } from "@/components/cart/cart-provider";
import { CartDrawerProvider } from "@/components/cart/cart-drawer";
import { SocialProofToast } from "@/components/ui/social-proof-toast";
import { TopBar } from "@/components/layout/top-bar";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { SITE_NAME } from "@/lib/site/config";
import { SITE_URL } from "@/lib/site/url";

export const viewport: Viewport = {
  // Android Chrome address-bar colour: brand yellow.
  themeColor: "#ffce00",
  // Android Chrome: resize the layout (not just the visual viewport) when the on-screen keyboard opens, so bottom sheets and
  // the checkout wizard's sticky footer sit above the keyboard. iOS Safari ignores this.
  interactiveWidget: "resizes-content",
};

// Tracking/verification IDs come from env (see .env.local for the expected formats). Each integration is skipped when its ID is
// unset. NEXT_PUBLIC_* values are inlined at build time, so changing them needs a rebuild, not just a restart.
const GOOGLE_SITE_VERIFICATION = process.env.GOOGLE_SITE_VERIFICATION?.trim();
const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();
const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim();

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Tiro Mobile Tyres",
  description: "Mobile tyre fitting. We come to you. Search by size, browse by brand, and book a fitting.",
  applicationName: SITE_NAME,
  openGraph: { siteName: SITE_NAME, locale: "en_AU", type: "website" },
  twitter: { card: "summary_large_image" },
  // Google Search Console ownership: renders <meta name="google-site-verification" ...> in <head>.
  // Omitted entirely when GOOGLE_SITE_VERIFICATION is unset.
  verification: GOOGLE_SITE_VERIFICATION ? { google: GOOGLE_SITE_VERIFICATION } : undefined,
};

/**
 * Montserrat (variable, 400-800) is the only typeface (design v2). The
 * `--font-montserrat` variable is mapped to `font-sans`/`font-display`/
 * `font-mono` in app/globals.css's `@theme inline` block.
 */
const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-montserrat",
  display: "swap",
});

// Deliberately NOT reading the session/zone cookies here (no `cookies()`
// call in this file). `cacheComponents` is off (next.config.ts), so any
// dynamic-API read in the root layout would force every route that shares it
// into per-request SSR, including the SSG/ISR pages that are the reason this
// is Next.js. `<AuthProvider>`, `<LocationProvider>` and `<CartProvider>`
// hydrate client-side after mount instead.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`h-full antialiased ${montserrat.variable}`}>
      <body className="flex min-h-full flex-col overflow-x-clip bg-tarmac text-text">
        <MotionProvider>
        <NavProgress />
        <ToastProvider>
        <CoverageData>
        <LocationProvider>
          <AuthProvider>
            <CartProvider>
              <CartDrawerProvider>
                <a
                  href="#page-content"
                  className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-control focus:bg-black focus:px-5 focus:py-3 focus:text-sm focus:font-bold focus:text-white"
                >
                  Skip to content
                </a>
                <TopBar />
                <SiteHeader />
                {/* The one `<main>` landmark for the whole site (pages must not
                    render their own `<main>`). The skip link targets its id. */}
                <main id="page-content" tabIndex={-1} className="flex-1 overflow-x-clip outline-none">
                  {children}
                </main>
                <SiteFooter />
                <SocialProofToast />
                <LocationAutoPrompt />
              </CartDrawerProvider>
            </CartProvider>
          </AuthProvider>
        </LocationProvider>
        </CoverageData>
        </ToastProvider>
        </MotionProvider>
        {/* Production only, so local dev/test traffic doesn't pollute analytics. */}
        {process.env.NODE_ENV === "production" && GA_MEASUREMENT_ID && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`} strategy="afterInteractive" />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA_MEASUREMENT_ID}');`}
            </Script>
          </>
        )}
        {process.env.NODE_ENV === "production" && META_PIXEL_ID && (
          <>
            <Script id="meta-pixel" strategy="afterInteractive">
              {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '${META_PIXEL_ID}');
fbq('track', 'PageView');`}
            </Script>
            <noscript>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img height="1" width="1" style={{ display: "none" }} alt="" src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`} />
            </noscript>
          </>
        )}
      </body>
    </html>
  );
}
