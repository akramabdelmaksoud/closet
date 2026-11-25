import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import { Providers } from "@/components/providers";
import "./globals.css";

const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

const sans = Manrope({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "RR Closet — Your Personal AI Luxury Stylist", template: "%s · RR Closet" },
  description:
    "RR Closet is a luxury digital wardrobe with an AI stylist: catalogue your closet, generate outfits scored for color, season, occasion and weather, and plan every look.",
  applicationName: "RR Closet",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "RR Closet" },
  formatDetection: { telephone: false },
  openGraph: {
    title: "RR Closet — Your Personal AI Luxury Stylist",
    description: "Your wardrobe, intelligently styled.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#F3FBF9",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Keep fixed headers/docks in place when the phone keyboard opens.
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:shadow-lift"
        >
          Skip to content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
