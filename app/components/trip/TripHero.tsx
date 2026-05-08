"use client";

import { useTripStore } from "@/app/lib/store";
import {
  ArrowRight,
  Calendar,
  Compass,
  Globe,
  MapPin,
  Sparkles,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { TripCreateDialog } from "./TripCreateDialog";

// Globe loads after first paint so the hero text is interactive immediately
// even on slow connections (mapbox-gl is ~600KB).
const HeroGlobe = dynamic(
  () => import("./HeroGlobe").then((m) => m.HeroGlobe),
  { ssr: false, loading: () => null }
);

export function TripHero() {
  const tripCount = useTripStore((s) => s.trips.length);
  const [hydrated, setHydrated] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setHydrated(true);
    setMounted(true);
  }, []);

  const ctaLabel = tripCount > 0 ? "Plan a new trip" : "Plan your first trip";

  return (
    <>
      <div className="relative min-h-screen overflow-hidden bg-[hsl(var(--bg-primary))]">
        {/* Globe backdrop. Static gradient sits behind it so the hero looks
            intentional even before mapbox-gl loads / when there's no token. */}
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse at 70% 40%, hsl(16 65% 22% / 0.55), transparent 55%), radial-gradient(ellipse at 20% 90%, hsl(265 50% 18% / 0.4), transparent 55%), hsl(var(--bg-primary))",
            }}
          />
        </div>
        <div className="absolute inset-0 [mask-image:radial-gradient(ellipse_at_60%_45%,black_30%,transparent_75%)]">
          <HeroGlobe />
        </div>
        {/* Vignette + bottom fade so text reads on top of the globe. */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, hsl(var(--bg-primary) / 0.0) 0%, hsl(var(--bg-primary) / 0.45) 70%, hsl(var(--bg-primary)) 100%)",
          }}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, hsl(var(--bg-primary) / 0.85) 0%, hsl(var(--bg-primary) / 0.45) 40%, hsl(var(--bg-primary) / 0) 70%)",
          }}
        />

        {/* Content */}
        <div className="relative z-10 flex min-h-screen flex-col">
          <header
            className="flex items-center justify-between px-6 py-5 md:px-10"
            style={{
              animation: mounted
                ? "slide-down 0.8s cubic-bezier(0.16, 1, 0.3, 1) both"
                : "none",
            }}
          >
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[hsl(var(--bg-elevated))] shadow-sm ring-1 ring-[hsl(var(--border))]">
                <Compass className="h-5 w-5 text-[hsl(var(--accent))]" />
              </div>
              <span className="text-lg font-semibold tracking-tight text-[hsl(var(--text-primary))]">
                Tinerari
              </span>
            </Link>

            {hydrated && tripCount > 0 && (
              <Link
                href="/trips"
                className="inline-flex items-center gap-1.5 rounded-full border border-[hsl(var(--border))] bg-[hsl(var(--bg-secondary))/0.7] px-4 py-2 text-sm font-medium text-[hsl(var(--text-primary))] backdrop-blur-md transition-colors hover:bg-[hsl(var(--bg-elevated))]"
              >
                My trips
                <span className="rounded-full bg-[hsl(var(--accent))/0.18] px-1.5 font-mono text-xs text-[hsl(var(--accent))]">
                  {tripCount}
                </span>
              </Link>
            )}
          </header>

          {/* Hero text */}
          <div className="flex flex-1 flex-col justify-end px-6 pb-20 md:px-10 lg:max-w-3xl">
            <div
              className="stagger-children"
              style={{
                animation: mounted
                  ? "slide-up 1s cubic-bezier(0.16, 1, 0.3, 1) 0.3s both"
                  : "none",
              }}
            >
              <p className="pill mb-5 border border-[hsl(var(--border))] bg-[hsl(var(--bg-secondary))/0.55] text-[hsl(var(--text-secondary))] backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5 text-[hsl(var(--accent))]" />
                Offline-first trip planner
              </p>

              <h1 className="font-display text-5xl leading-[1.05] text-[hsl(var(--text-primary))] md:text-7xl lg:text-8xl">
                What&apos;s on your{" "}
                <span className="whitespace-nowrap">
                  <em
                    className="font-display not-italic text-[hsl(var(--accent))]"
                    style={{ fontFamily: "var(--font-instrument-serif)", fontStyle: "italic" }}
                  >
                    i
                  </em>
                  <span>tinerari?</span>
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-[hsl(var(--text-secondary))] md:text-lg">
                Day-by-day itineraries with live maps, real travel times, and
                budgets — all stored locally on your device. No account needed.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  onClick={() => setDialogOpen(true)}
                  className="group inline-flex items-center gap-2 rounded-full bg-[hsl(var(--accent))] px-6 py-3.5 text-sm font-semibold text-[hsl(var(--accent-foreground))] shadow-xl transition-all hover:bg-[hsl(var(--accent-hover))] active:scale-[0.98]"
                >
                  {ctaLabel}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </button>
                {hydrated && tripCount > 0 && (
                  <Link
                    href="/trips"
                    className="inline-flex items-center gap-1.5 px-4 py-3.5 text-sm font-medium text-[hsl(var(--text-secondary))] underline-offset-4 transition-colors hover:text-[hsl(var(--text-primary))] hover:underline"
                  >
                    View my trips →
                  </Link>
                )}
              </div>
            </div>

            {/* Feature pills */}
            <div
              className="mt-12 flex flex-wrap gap-2"
              style={{
                animation: mounted
                  ? "slide-up 0.9s cubic-bezier(0.16, 1, 0.3, 1) 0.8s both"
                  : "none",
              }}
            >
              {[
                { icon: MapPin, label: "Interactive maps" },
                { icon: Calendar, label: "Day-by-day plans" },
                { icon: Wallet, label: "Budget tracking" },
                { icon: Globe, label: "Works offline" },
              ].map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  className="inline-flex items-center gap-2 rounded-full border border-[hsl(var(--border))] bg-[hsl(var(--bg-secondary))/0.6] px-3.5 py-1.5 text-xs font-medium text-[hsl(var(--text-secondary))] backdrop-blur-md"
                >
                  <Icon className="h-3.5 w-3.5 text-[hsl(var(--accent))]" />
                  {label}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <TripCreateDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </>
  );
}
