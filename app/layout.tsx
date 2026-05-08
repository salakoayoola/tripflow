import type { Metadata } from "next";
import "./globals.css";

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
    <html lang="en">
      <body className="min-h-screen bg-[hsl(var(--bg-primary))] text-[hsl(var(--text-primary))] antialiased">
        {children}
      </body>
    </html>
  );
}
