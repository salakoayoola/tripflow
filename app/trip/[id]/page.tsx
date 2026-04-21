"use client";

import { useParams } from "next/navigation";
import { useTripStore } from "@/app/lib/store";
import { DayTabs } from "@/app/components/itinerary/DayTabs";
import { ItineraryTimeline } from "@/app/components/itinerary/ItineraryTimeline";
import { TripMap } from "@/app/components/map/TripMap";
import { Button } from "@/app/components/ui/button";
import { ArrowLeft, MapPin, Calendar } from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";

export default function TripPage() {
  const params = useParams();
  const tripId = params.id as string;

  const trip = useTripStore((state) => state.trips.find((t) => t.id === tripId));
  const currentDayId = useTripStore((state) => state.currentDayId);
  const setCurrentTrip = useTripStore((state) => state.setCurrentTrip);

  // Set current trip on mount
  if (trip && typeof window !== "undefined") {
    setCurrentTrip(tripId);
  }

  if (!trip) {
    return (
      <div className="container mx-auto px-4 py-8">
        <p className="text-stone-500">Trip not found</p>
        <Link href="/">
          <Button variant="outline" className="mt-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to trips
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-stone-200 bg-white">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div className="flex-1">
              <h1 className="text-2xl font-bold">{trip.title}</h1>
              <div className="flex items-center gap-4 text-sm text-stone-600">
                <span className="flex items-center gap-1">
                  <MapPin className="h-4 w-4" />
                  {trip.destination}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  {format(new Date(trip.startDate), "MMM d")} -{" "}
                  {format(new Date(trip.endDate), "MMM d, yyyy")}
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Day Tabs */}
      <div className="border-b border-stone-200 bg-white">
        <div className="container mx-auto px-4 py-2">
          <DayTabs tripId={tripId} />
        </div>
      </div>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Itinerary */}
          <div>
            {currentDayId ? (
              <ItineraryTimeline tripId={tripId} dayId={currentDayId} />
            ) : (
              <p className="text-stone-500">Select a day to view activities</p>
            )}
          </div>

          {/* Map */}
          <div className="h-[600px] lg:sticky lg:top-6">
            <TripMap tripId={tripId} dayId={currentDayId} />
          </div>
        </div>
      </main>
    </div>
  );
}
