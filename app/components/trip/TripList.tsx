"use client";

import { useTripStore } from "@/app/lib/store";
import {
  searchDestinations,
  DestinationResult,
} from "@/app/lib/nominatim";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/app/components/ui/dialog";
import {
  Plus,
  MapPin,
  Calendar,
  Trash2,
  ArrowRight,
  Compass,
  Wallet,
  Globe,
  Sparkles,
  Loader2,
  Search,
} from "lucide-react";
import Link from "next/link";
import { useState, useEffect, useRef, useCallback } from "react";
import { format, differenceInDays, addDays } from "date-fns";
import { Trip } from "@/app/types";
import Image from "next/image";
import { useRouter } from "next/navigation";

/* ─── Debounce hook ───────────────────────────────────── */

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

/* ────────────────────────────────────────────────────────
   Smart Destination Input — Nominatim autocomplete
   ──────────────────────────────────────────────────────── */

function DestinationInput({
  value,
  onChange,
  onSelect,
}: {
  value: string;
  onChange: (v: string) => void;
  onSelect: (dest: DestinationResult) => void;
}) {
  const [results, setResults] = useState<DestinationResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const debouncedQuery = useDebounce(value, 300);

  // Fetch suggestions when query changes
  useEffect(() => {
    if (!debouncedQuery || debouncedQuery.length < 2) {
      setResults([]);
      setOpen(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    searchDestinations(debouncedQuery).then((data) => {
      if (!cancelled) {
        setResults(data);
        setOpen(data.length > 0);
        setSelectedIndex(-1);
        setLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery]);

  // Click outside to close
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const handleSelect = useCallback(
    (result: DestinationResult) => {
      onChange(result.displayName);
      onSelect(result);
      setOpen(false);
      setResults([]);
    },
    [onChange, onSelect]
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open || results.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        prev < results.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        prev > 0 ? prev - 1 : results.length - 1
      );
    } else if (e.key === "Enter" && selectedIndex >= 0) {
      e.preventDefault();
      handleSelect(results[selectedIndex]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  // Type emoji for location type
  const getTypeIcon = (type: string) => {
    const map: Record<string, string> = {
      city: "🏙️",
      town: "🏘️",
      country: "🌍",
      state: "📍",
      island: "🏝️",
      village: "🏡",
      administrative: "📍",
    };
    return map[type] || "📍";
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[hsl(30_6%_62%)]" />
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => results.length > 0 && setOpen(true)}
          placeholder="Search cities, countries, regions…"
          autoComplete="off"
          className="w-full rounded-xl border border-[hsl(30_12%_90%)] bg-[hsl(38_25%_97%)] py-3 pl-10 pr-10 text-sm transition-all duration-200 placeholder:text-[hsl(30_6%_72%)] focus:border-[hsl(16_75%_54%)] focus:outline-none focus:ring-2 focus:ring-[hsl(16_75%_54%)/0.15]"
        />
        {loading && (
          <Loader2 className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[hsl(16_75%_54%)]" />
        )}
      </div>

      {/* Dropdown */}
      {open && results.length > 0 && (
        <div className="absolute z-50 mt-1.5 w-full overflow-hidden rounded-xl border border-[hsl(30_12%_90%)] bg-white shadow-xl">
          {results.map((result, index) => (
            <button
              key={result.id}
              onClick={() => handleSelect(result)}
              className={`flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition-colors ${
                index === selectedIndex
                  ? "bg-[hsl(16_55%_94%)]"
                  : "hover:bg-[hsl(38_25%_97%)]"
              }`}
            >
              <span className="text-base">{getTypeIcon(result.type)}</span>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-[hsl(30_15%_12%)]">
                  {result.name}
                </p>
                <p className="truncate text-xs text-[hsl(30_6%_62%)]">
                  {result.country}
                  {result.type !== "country" && result.country !== result.name
                    ? ` · ${result.type}`
                    : ""}
                </p>
              </div>
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[hsl(30_6%_72%)]" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ────────────────────────────────────────────────────────
   Hero / Onboarding — shown when no trips exist
   ──────────────────────────────────────────────────────── */

function OnboardingHero({ onStart }: { onStart: () => void }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Background image with overlay */}
      <div className="absolute inset-0">
        <Image
          src="/images/hero-amalfi.png"
          alt="Amalfi Coast at golden hour"
          fill
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/10 to-[hsl(42_33%_98%)]" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/30 via-transparent to-transparent" />
      </div>

      {/* Content */}
      <div className="relative z-10 flex min-h-screen flex-col">
        {/* Top bar */}
        <header
          className="flex items-center justify-between px-6 py-5 md:px-10"
          style={{
            animation: mounted
              ? "slide-down 0.8s cubic-bezier(0.16, 1, 0.3, 1) both"
              : "none",
          }}
        >
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/90 shadow-sm backdrop-blur-sm">
              <Compass className="h-5 w-5 text-[hsl(16_75%_54%)]" />
            </div>
            <span className="text-lg font-semibold tracking-tight text-white drop-shadow-md">
              Tinerari
            </span>
          </div>
        </header>

        {/* Hero text */}
        <div className="flex flex-1 flex-col justify-end px-6 pb-20 md:px-10 lg:max-w-2xl">
          <div
            className="stagger-children"
            style={{
              animation: mounted
                ? "slide-up 1s cubic-bezier(0.16, 1, 0.3, 1) 0.3s both"
                : "none",
            }}
          >
            <p className="pill mb-5 border border-white/20 bg-white/10 text-white/90 backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" />
              Offline-first trip planner
            </p>

            <h1 className="font-display text-5xl text-white drop-shadow-lg md:text-7xl lg:text-8xl">
              Every day,
              <br />
              <em className="text-[hsl(16_80%_72%)]">plotted.</em>
            </h1>

            <p className="mt-5 max-w-md text-base leading-relaxed text-white/80 drop-shadow-sm md:text-lg">
              Plan day-by-day itineraries with maps, budgets, and places — all
              stored locally on your device. No account needed.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <button
                onClick={onStart}
                className="group inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-[hsl(30_15%_12%)] shadow-xl transition-all hover:bg-[hsl(16_75%_54%)] hover:text-white hover:shadow-2xl active:scale-[0.98]"
              >
                Plan your first trip
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>

          {/* Feature pills */}
          <div
            className="mt-12 flex flex-wrap gap-3"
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
                className="glass glass-border inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium text-[hsl(30_15%_12%)]"
              >
                <Icon className="h-3.5 w-3.5 text-[hsl(16_75%_54%)]" />
                {label}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────────
   Trip Card — premium card with cover image + actions
   ──────────────────────────────────────────────────────── */

function TripCard({
  trip,
  onDelete,
}: {
  trip: Trip;
  onDelete: (id: string) => void;
}) {
  const daysCount =
    differenceInDays(new Date(trip.endDate), new Date(trip.startDate)) + 1;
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

  // Assign a cover based on destination hash
  const covers = [
    "/images/card-tokyo.png",
    "/images/card-santorini.png",
    "/images/hero-amalfi.png",
  ];
  const coverIndex =
    trip.destination.split("").reduce((a, c) => a + c.charCodeAt(0), 0) %
    covers.length;

  return (
    <Link href={`/trip/${trip.id}`} className="group block">
      <article className="relative overflow-hidden rounded-2xl bg-white shadow-sm transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
        {/* Cover image */}
        <div className="relative h-44 overflow-hidden">
          <Image
            src={trip.coverImage || covers[coverIndex]}
            alt={trip.destination}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />

          {/* Delete button */}
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onDelete(trip.id);
            }}
            className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/20 text-white/70 opacity-0 backdrop-blur-sm transition-all hover:bg-red-500/80 hover:text-white group-hover:opacity-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>

          {/* Destination overlay */}
          <div className="absolute bottom-3 left-4 right-4">
            <h3 className="text-lg font-semibold text-white drop-shadow-sm">
              {trip.title}
            </h3>
            <div className="flex items-center gap-1.5 text-sm text-white/80">
              <MapPin className="h-3 w-3" />
              {trip.destination}
            </div>
          </div>
        </div>

        {/* Card body */}
        <div className="p-4">
          {/* Date + days */}
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-1.5 text-[hsl(30_8%_42%)]">
              <Calendar className="h-3.5 w-3.5" />
              <span>
                {format(new Date(trip.startDate), "MMM d")} –{" "}
                {format(new Date(trip.endDate), "MMM d")}
              </span>
            </div>
            <span className="font-mono text-xs text-[hsl(30_6%_62%)]">
              {daysCount}d · {totalActivities} activities
            </span>
          </div>

          {/* Budget bar */}
          {trip.budget && trip.budget > 0 && (
            <div className="mt-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[hsl(30_8%_42%)]">Budget</span>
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
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[hsl(30_12%_92%)]">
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
      </article>
    </Link>
  );
}

/* ────────────────────────────────────────────────────────
   Create Trip Dialog — minimal, Wanderlog-inspired
   Only 3 fields: name, destination (smart), start date
   ──────────────────────────────────────────────────────── */

function CreateTripDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const createTrip = useTripStore((state) => state.createTrip);
  const router = useRouter();

  const [tripName, setTripName] = useState("");
  const [destination, setDestination] = useState("");
  const [selectedDest, setSelectedDest] = useState<DestinationResult | null>(
    null
  );
  const [startDate, setStartDate] = useState("");
  const [creating, setCreating] = useState(false);

  // Reset on close
  useEffect(() => {
    if (!open) {
      setTripName("");
      setDestination("");
      setSelectedDest(null);
      setStartDate("");
      setCreating(false);
    }
  }, [open]);

  // Auto-generate trip name from destination
  useEffect(() => {
    if (selectedDest && !tripName) {
      setTripName(`Trip to ${selectedDest.name}`);
    }
  }, [selectedDest, tripName]);

  // Default start date to tomorrow
  useEffect(() => {
    if (!startDate) {
      setStartDate(format(addDays(new Date(), 1), "yyyy-MM-dd"));
    }
  }, [startDate]);

  const handleCreate = () => {
    if (!destination.trim() || !startDate) return;

    setCreating(true);

    const name = tripName.trim() || `Trip to ${destination.split(",")[0]}`;

    const tripId = createTrip({
      title: name,
      destination: destination,
      destinationLat: selectedDest?.lat,
      destinationLng: selectedDest?.lng,
      startDate,
      // endDate intentionally omitted — store defaults to +3 days
      currency: "USD",
    });

    // Navigate immediately to the trip
    if (tripId) {
      router.push(`/trip/${tripId}`);
    }

    onOpenChange(false);
  };

  const isValid = destination.trim().length > 0 && startDate;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden rounded-2xl border-0 p-0 shadow-2xl sm:max-w-md">
        {/* Compact header */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[hsl(16_75%_54%)] to-[hsl(30_70%_50%)] px-6 pb-5 pt-6 noise">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-white">
              Where to next?
            </DialogTitle>
          </DialogHeader>
        </div>

        {/* Streamlined form — just the essentials */}
        <div className="space-y-5 p-6">
          {/* Destination — smart autocomplete (THE primary field) */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium uppercase tracking-wider text-[hsl(30_8%_42%)]">
              Destination
            </label>
            <DestinationInput
              value={destination}
              onChange={setDestination}
              onSelect={(dest) => {
                setSelectedDest(dest);
                setDestination(dest.displayName);
              }}
            />
          </div>

          {/* Trip name — auto-fills from destination */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium uppercase tracking-wider text-[hsl(30_8%_42%)]">
              Trip name{" "}
              <span className="normal-case text-[hsl(30_6%_62%)]">
                (auto-filled)
              </span>
            </label>
            <input
              type="text"
              value={tripName}
              onChange={(e) => setTripName(e.target.value)}
              placeholder="Trip to..."
              className="w-full rounded-xl border border-[hsl(30_12%_90%)] bg-[hsl(38_25%_97%)] px-4 py-3 text-sm transition-all placeholder:text-[hsl(30_6%_72%)] focus:border-[hsl(16_75%_54%)] focus:outline-none focus:ring-2 focus:ring-[hsl(16_75%_54%)/0.15]"
            />
          </div>

          {/* Start date — just one date */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium uppercase tracking-wider text-[hsl(30_8%_42%)]">
              When?
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              min={format(new Date(), "yyyy-MM-dd")}
              className="w-full rounded-xl border border-[hsl(30_12%_90%)] bg-[hsl(38_25%_97%)] px-4 py-3 text-sm transition-all focus:border-[hsl(16_75%_54%)] focus:outline-none focus:ring-2 focus:ring-[hsl(16_75%_54%)/0.15]"
            />
            <p className="text-[11px] text-[hsl(30_6%_62%)]">
              You can adjust trip length later. We&apos;ll start with 4 days.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-[hsl(30_12%_92%)] bg-[hsl(38_25%_97%)] px-6 py-4">
          <button
            onClick={handleCreate}
            disabled={!isValid || creating}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[hsl(16_75%_54%)] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[hsl(16_75%_48%)] hover:shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {creating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating…
              </>
            ) : (
              <>
                Start planning
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ────────────────────────────────────────────────────────
   Main TripList — dashboard with header & grid
   ──────────────────────────────────────────────────────── */

export function TripList() {
  const trips = useTripStore((state) => state.trips);
  const deleteTrip = useTripStore((state) => state.deleteTrip);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  // Zustand hydration gate
  useEffect(() => setHydrated(true), []);

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Compass className="h-8 w-8 animate-spin text-[hsl(16_75%_54%)]" />
          <p className="text-sm text-[hsl(30_6%_62%)]">Loading your trips…</p>
        </div>
      </div>
    );
  }

  // No trips → show onboarding hero
  if (trips.length === 0) {
    return (
      <>
        <OnboardingHero onStart={() => setIsDialogOpen(true)} />
        <CreateTripDialog
          open={isDialogOpen}
          onOpenChange={setIsDialogOpen}
        />
      </>
    );
  }

  // Has trips → show dashboard
  return (
    <>
      <div className="min-h-screen">
        {/* Dashboard header */}
        <header className="glass glass-border sticky top-0 z-30 border-b">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[hsl(16_55%_94%)]">
                <Compass className="h-5 w-5 text-[hsl(16_75%_54%)]" />
              </div>
              <div>
                <h1 className="text-lg font-semibold tracking-tight">
                  Tinerari
                </h1>
              </div>
            </div>

            <button
              onClick={() => setIsDialogOpen(true)}
              className="group inline-flex items-center gap-2 rounded-full bg-[hsl(16_75%_54%)] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:bg-[hsl(16_75%_48%)] hover:shadow-md active:scale-[0.98]"
            >
              <Plus className="h-4 w-4" />
              New trip
            </button>
          </div>
        </header>

        {/* Trip grid */}
        <main className="mx-auto max-w-6xl px-6 py-8">
          <div className="mb-6">
            <h2 className="font-display text-3xl md:text-4xl">Your trips</h2>
            <p className="mt-1 text-sm text-[hsl(30_8%_42%)]">
              {trips.length} {trips.length === 1 ? "trip" : "trips"} planned
            </p>
          </div>

          <div className="stagger-children grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {trips.map((trip) => (
              <TripCard key={trip.id} trip={trip} onDelete={deleteTrip} />
            ))}
          </div>
        </main>
      </div>

      <CreateTripDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
      />
    </>
  );
}
