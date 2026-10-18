import type { Metadata, Viewport } from "next";
import { Newsreader, IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CommandK } from "@/components/CommandK";
import { getFeed } from "@/lib/data";
import { istTime } from "@/lib/format";

const serif = Newsreader({ subsets: ["latin"], variable: "--font-serif", display: "swap", style: ["normal", "italic"], weight: ["400"] });
const sans = IBM_Plex_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap", weight: ["400", "500", "600"] });
const mono = IBM_Plex_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap", weight: ["500", "600"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://mornket.vercel.app"),
  title: { default: "Mornket — Signals for Physical AI, Robotics & Hardware", template: "%s · Mornket" },
  description: "A live signal desk for Physical AI, robotics and the hardware beneath them: ranked news from original publishers, a sourced funding tracker, entity profiles and cited market sizing.",
  openGraph: { title: "Mornket — Signals for Physical AI, Robotics & Hardware", description: "Ranked signals from original publishers, sourced deals, entity profiles and cited TAM/SAM/SOM.", url: "https://mornket.vercel.app", siteName: "Mornket", type: "website" },
  twitter: { card: "summary_large_image" },
  icons: { icon: "/icon.svg" },
};
export const viewport: Viewport = { themeColor: "#f3f0e8", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const feed = await getFeed();
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} ${mono.variable}`}>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <Header stamp={`${istTime(feed.generatedAt)} IST`} />
        <main id="main">{children}</main>
        <Footer />
        <CommandK />
      </body>
    </html>
  );
}
