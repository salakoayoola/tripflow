"use client";

import { useTripStore } from "@/app/lib/store";
import {
  ArrowLeft,
  Calendar,
  Compass,
  MapPin,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { differenceInDays, format, parseISO } from "date-fns";
import { useEffect, useState } from "react";
import { Trip } from "@/app/types";
import { TripCreateDialog } from "./TripCreateDialog";

/* ─── Trip card ──────────────────────────────────────────── */

function TripCard({
  trip,
  onDelete,
}: {
  trip: Trip;
  onDelete: (id: string) => void;
}) {
  const startDate = parseISO(trip.startDate);
  const endDate = parseISO(trip.endDate);
  const daysCount = differenceInDays(endDate, startDate) + 1;
  const totalActivities = trip.days.reduce(
    (sum, day) => sum + day.activities.length,
    0
  );
  const totalCost = trip.days.reduce(
    (total, day) =>
      total +
      day.activities.reduce(
        (dayTotal, activity) => dayTotal + (activity.cost || 0),
        0
      ),
    0
  );

  const covers = [
    "/images/card-tokyo.png",
    "/images/card-santorini.png",
    "/images/hero-amalfi.png",
  ];
  // Cover image is stable per-trip — derived from whatever string we have
  // (destination once anchored, else title) so the card doesn't reshuffle
  // when the user adds the first place.
  const coverSeed = trip.destination || trip.title || "";
  const coverIndex =
    coverSeed.split("").reduce((a, c) => a + c.charCodeAt(0), 0) % covers.length;

  return (
    <article className="group relative overflow-hidden rounded-2xl bg-[hsl(var(--bg-elevated))] shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
      <button
        onClick={() => onDelete(trip.id)}
        aria-label={`Delete ${trip.title}`}
        className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/20 text-white/70 opacity-0 backdrop-blur-sm transition-all hover:bg-red-500/80 hover:text-white group-hover:opacity-100"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>

      <Link href={`/trip/${trip.id}`} className="block focus-visible:outline-none">
        <div className="relative h-44 overflow-hidden">
          <Image
            src={trip.coverImage || covers[coverIndex]}
            alt={trip.destination || trip.title}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />

          <div className="absolute bottom-3 left-4 right-4">
            <h3 className="text-lg font-semibold text-white drop-shadow-sm">
              {trip.title}
            </h3>
            {trip.destination && (
              <div className="flex items-center gap-1.5 text-sm text-white/80">
                <MapPin className="h-3 w-3" />
                {trip.destination}
              </div>
            )}
          </div>
        </div>

        <div className="p-4">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-1.5 text-[hsl(var(--text-secondary))]">
              <Calendar className="h-3.5 w-3.5" />
              <span>
                {format(startDate, "MMM d")} – {format(endDate, "MMM d")}
              </span>
            </div>
            <span className="font-mono text-xs text-[hsl(var(--text-tertiary))]">
              {daysCount}d · {totalActivities} activities
            </span>
          </div>

          {trip.budget && trip.budget > 0 && (
            <div className="mt-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[hsl(var(--text-secondary))]">Budget</span>
                <span
                  className={`font-mono font-medium ${
                    totalCost > trip.budget
                      ? "text-[hsl(0_72%_55%)]"
                      : "text-[hsl(155_60%_42%)]"
                  }`}
                >
                  {new Intl.NumberFormat("en-US", {
                    style: "currency",
                    currency: trip.currency || "USD",
                    maximumFractionDigits: 0,
                  }).format(totalCost)}{" "}
                  /{" "}
                  {new Intl.NumberFormat("en-US", {
                    style: "currency",
                    currency: trip.currency || "USD",
                    maximumFractionDigits: 0,
                  }).format(trip.budget)}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[hsl(var(--border-subtle))]">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    totalCost > trip.budget
                      ? "bg-[hsl(0_72%_55%)]"
                      : "bg-[hsl(155_60%_42%)]"
                  }`}
                  style={{
                    width: `${Math.min(
                      (totalCost / trip.budget) * 100,
                      100
                    )}%`,
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </Link>
    </article>
  );
}

/* ─── Trips dashboard ────────────────────────────────────── */

export function TripsList() {
  const trips = useTripStore((s) => s.trips);
  const deleteTrip = useTripStore((s) => s.deleteTrip);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => setHydrated(true), []);

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Compass className="h-8 w-8 animate-spin text-[hsl(var(--accent))]" />
          <p className="text-sm text-[hsl(var(--text-tertiary))]">Loading your trips…</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="min-h-screen">
        <header className="glass glass-border sticky top-0 z-30 border-b">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
            <Link href="/" className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[hsl(var(--accent-soft))]">
                <Compass className="h-5 w-5 text-[hsl(var(--accent))]" />
              </div>
              <h1 className="text-lg font-semibold tracking-tight">Tinerari</h1>
            </Link>

            <div className="flex items-center gap-2">
              <Link
                href="/"
                className="hidden sm:inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-medium text-[hsl(var(--text-secondary))] transition-colors hover:bg-[hsl(var(--bg-secondary))] hover:text-[hsl(var(--text-primary))]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Home
              </Link>
              <button
                onClick={() => setDialogOpen(true)}
                className="group inline-flex items-center gap-2 rounded-full bg-[hsl(var(--accent))] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:bg-[hsl(var(--accent-hover))] hover:shadow-md active:scale-[0.98]"
              >
                <Plus className="h-4 w-4" />
                New trip
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-6 py-8">
          <div className="mb-6">
            <h2 className="font-display text-3xl md:text-4xl">Your trips</h2>
            <p className="mt-1 text-sm text-[hsl(var(--text-secondary))]">
              {trips.length === 0
                ? "Nothing planned yet — start your first one."
                : `${trips.length} ${trips.length === 1 ? "trip" : "trips"} planned`}
            </p>
          </div>

          {trips.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[hsl(var(--border))] bg-[hsl(var(--bg-secondary))/0.6] p-12 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[hsl(var(--accent-soft))]">
                <Sparkles className="h-7 w-7 text-[hsl(var(--accent))]" />
              </div>
              <p className="font-display text-xl">No trips yet</p>
              <p className="mt-2 max-w-sm text-sm text-[hsl(var(--text-secondary))]">
                Trips you create will live here. Make one now or head back to
                the homepage.
              </p>
              <button
                onClick={() => setDialogOpen(true)}
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-[hsl(var(--accent))] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:bg-[hsl(var(--accent-hover))] hover:shadow-md active:scale-[0.98]"
              >
                <Plus className="h-4 w-4" />
                Plan your first trip
              </button>
            </div>
          ) : (
            <div className="stagger-children grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {trips.map((trip) => (
                <TripCard key={trip.id} trip={trip} onDelete={deleteTrip} />
              ))}
            </div>
          )}
        </main>
      </div>

      <TripCreateDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </>
  );
}
