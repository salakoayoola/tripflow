import type { Metadata } from "next";
import { DM_Sans, Instrument_Serif } from "next/font/google";
import "./globals.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
  weight: ["300", "400", "500", "600", "700"],
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  variable: "--font-instrument-serif",
  display: "swap",
  weight: "400",
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "Tinerari — Every day, plotted.",
  description:
    "Plan your perfect trip with day-by-day itineraries, interactive maps, and smart budget tracking. Offline-first, privacy-focused, and beautifully simple.",
  keywords: ["trip planner", "itinerary", "travel", "offline", "budget tracker"],
  openGraph: {
    title: "Tinerari — Every day, plotted.",
    description: "Day-by-day trip planning that works offline.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${dmSans.variable} ${instrumentSerif.variable}`}
    >
      <body className="min-h-screen bg-[hsl(42_33%_98%)] text-[hsl(30_15%_12%)] antialiased">
        {children}
      </body>
    </html>
  );
}
