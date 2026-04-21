"use client";

import { useParams } from "next/navigation";
import { useTripStore } from "@/app/lib/store";
import { DayTabs } from "@/app/components/itinerary/DayTabs";
import { ItineraryTimeline } from "@/app/components/itinerary/ItineraryTimeline";
import { TripMap } from "@/app/components/map/TripMap";
import { Button } from "@/app/components/ui/button";
import { ArrowLeft, MapPin, Calendar, Compass, Wallet } from "lucide-react";
import Link from "next/link";
import { format, differenceInDays } from "date-fns";
import { useEffect, useState } from "react";

export default function TripPage() {
  const params = useParams();
  const tripId = params.id as string;

  const trip = useTripStore((state) => state.trips.find((t) => t.id === tripId));
  const currentDayId = useTripStore((state) => state.currentDayId);
  const setCurrentTrip = useTripStore((state) => state.setCurrentTrip);
  const [hydrated, setHydrated] = useState(false);

  // Fix: properly wrap setCurrentTrip in useEffect to avoid infinite re-render
  useEffect(() => {
    setHydrated(true);
    if (tripId) {
      setCurrentTrip(tripId);
    }
  }, [tripId, setCurrentTrip]);

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Compass className="h-8 w-8 animate-spin text-[hsl(16_75%_54%)]" />
          <p className="text-sm text-[hsl(30_6%_62%)]">Loading trip…</p>
        </div>
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[hsl(16_55%_94%)]">
          <Compass className="h-8 w-8 text-[hsl(16_75%_54%)]" />
        </div>
        <h2 className="font-display text-2xl">Trip not found</h2>
        <p className="text-sm text-[hsl(30_8%_42%)]">
          This trip may have been deleted or the link is incorrect.
        </p>
        <Link href="/">
          <Button variant="outline" className="mt-2 rounded-xl">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to trips
          </Button>
        </Link>
      </div>
    );
  }

  const daysCount = differenceInDays(new Date(trip.endDate), new Date(trip.startDate)) + 1;
  const totalCost = trip.days.reduce(
    (total, day) =>
      total + day.activities.reduce((dayTotal, act) => dayTotal + (act.cost || 0), 0),
    0
  );

  return (
    <div className="min-h-screen bg-[hsl(42_33%_98%)]">
      {/* Header */}
      <header className="glass glass-border sticky top-0 z-30 border-b">
        <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/">
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 rounded-xl hover:bg-[hsl(16_55%_94%)]"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>

            <div className="min-w-0 flex-1">
              <h1 className="truncate text-lg font-semibold tracking-tight">
                {trip.title}
              </h1>
              <div className="flex items-center gap-3 text-sm text-[hsl(30_8%_42%)]">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[hsl(16_75%_54%)]" />
                  {trip.destination}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-[hsl(16_75%_54%)]" />
                  {format(new Date(trip.startDate), "MMM d")} –{" "}
                  {format(new Date(trip.endDate), "MMM d")}
                </span>
                <span className="font-mono text-xs text-[hsl(30_6%_62%)]">
                  {daysCount} days
                </span>
              </div>
            </div>

            {/* Budget badge in header */}
            {trip.budget && trip.budget > 0 && (
              <div className="hidden items-center gap-2 rounded-xl bg-[hsl(38_25%_95%)] px-3 py-2 sm:inline-flex">
                <Wallet className="h-4 w-4 text-[hsl(16_75%_54%)]" />
                <span className="font-mono text-sm font-medium">
                  {new Intl.NumberFormat("en-US", {
                    style: "currency",
                    currency: trip.currency || "USD",
                    maximumFractionDigits: 0,
                  }).format(totalCost)}
                  <span className="text-[hsl(30_6%_62%)]">
                    {" / "}
                    {new Intl.NumberFormat("en-US", {
                      style: "currency",
                      currency: trip.currency || "USD",
                      maximumFractionDigits: 0,
                    }).format(trip.budget)}
                  </span>
                </span>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Day Tabs */}
      <div className="glass glass-border sticky top-[73px] z-20 border-b">
        <div className="mx-auto max-w-7xl px-4 py-2 sm:px-6">
          <DayTabs tripId={tripId} />
        </div>
      </div>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
          {/* Itinerary */}
          <div>
            {currentDayId ? (
              <ItineraryTimeline tripId={tripId} dayId={currentDayId} />
            ) : (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[hsl(30_12%_90%)] bg-white/60 p-10 text-center">
                <Calendar className="mb-3 h-8 w-8 text-[hsl(30_6%_62%)]" />
                <p className="font-display text-lg">Select a day</p>
                <p className="mt-1 text-sm text-[hsl(30_8%_42%)]">
                  Pick a day above to view and edit activities
                </p>
              </div>
            )}
          </div>

          {/* Map */}
          <div className="h-[500px] overflow-hidden rounded-2xl shadow-sm lg:sticky lg:top-[140px] lg:h-[calc(100vh-180px)]">
            <TripMap tripId={tripId} dayId={currentDayId ?? undefined} />
          </div>
        </div>
      </main>
    </div>
  );
}
