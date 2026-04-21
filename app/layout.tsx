import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TripFlow - Trip Planner",
  description: "Plan your perfect trip with day-by-day itineraries",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-stone-50">{children}</body>
    </html>
  );
}
