"use client";

import { useTripStore } from "@/app/lib/store";
import {
  searchPlacesForActivity,
  ActivityPlaceResult,
} from "@/app/lib/nominatim";
import { Activity, ActivityType, ActivityTypeLabels } from "@/app/types";
import { formatTime, formatDuration, formatCurrency } from "@/app/lib/utils";
import {
  Clock,
  MapPin,
  Wallet,
  GripVertical,
  Trash2,
  Pencil,
  Plus,
  Sparkles,
  Loader2,
  Search,
  ChevronDown,
  ChevronUp,
  X,
} from "lucide-react";
import { useState, useEffect, useRef, useCallback } from "react";

/* ─── Debounce hook ───────────────────────────────────── */

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

/* ─── Activity type styling ──────────────────────────── */

const ACTIVITY_COLORS: Record<string, string> = {
  sightseeing: "265 60% 62%",
  food: "36 90% 55%",
  transport: "215 70% 55%",
  accommodation: "160 55% 45%",
  shopping: "335 65% 58%",
  activity: "145 55% 45%",
  custom: "30 10% 55%",
};

const ACTIVITY_ICONS: Record<string, string> = {
  sightseeing: "🏛️",
  food: "🍽️",
  transport: "🚗",
  accommodation: "🏨",
  shopping: "🛍️",
  activity: "🎯",
  custom: "📝",
};

/* ────────────────────────────────────────────────────────
   Inline Place Search Bar — the primary way to add activities
   Think Wanderlog's bottom-of-day search bar
   ──────────────────────────────────────────────────────── */

function InlineAddBar({
  tripId,
  dayId,
  destinationLat,
  destinationLng,
}: {
  tripId: string;
  dayId: string;
  destinationLat?: number;
  destinationLng?: number;
}) {
  const addActivity = useTripStore((state) => state.addActivity);
  const trip = useTripStore((state) =>
    state.trips.find((t) => t.id === tripId)
  );

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ActivityPlaceResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const debouncedQuery = useDebounce(query, 350);

  // Fetch suggestions
  useEffect(() => {
    if (!debouncedQuery || debouncedQuery.length < 2) {
      setResults([]);
      setOpen(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    const viewbox =
      destinationLat && destinationLng
        ? { lat: destinationLat, lng: destinationLng, radius: 0.5 }
        : undefined;

    searchPlacesForActivity(debouncedQuery, viewbox).then((data) => {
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
  }, [debouncedQuery, destinationLat, destinationLng]);

  // Click outside
  useEffect(() => {
    function handle(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  const addFromPlace = useCallback(
    (result: ActivityPlaceResult) => {
      addActivity(tripId, dayId, {
        dayId,
        title: result.name,
        type: result.type,
        currency: trip?.currency || "USD",
        place: {
          id: result.id,
          name: result.name,
          address: result.address,
          lat: result.lat,
          lng: result.lng,
          osmId: `${result.osmType}-${result.osmId}`,
          type: result.osmClass,
        },
        placeId: result.id,
      });
      setQuery("");
      setResults([]);
      setOpen(false);
    },
    [addActivity, tripId, dayId, trip?.currency]
  );

  // Freeform entry — Enter on empty results
  const addFreeform = useCallback(() => {
    if (!query.trim()) return;
    addActivity(tripId, dayId, {
      dayId,
      title: query.trim(),
      type: ActivityType.CUSTOM,
      currency: trip?.currency || "USD",
    });
    setQuery("");
    setResults([]);
    setOpen(false);
  }, [addActivity, tripId, dayId, query, trip?.currency]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" && open) {
      e.preventDefault();
      setSelectedIndex((i) => (i < results.length - 1 ? i + 1 : 0));
    } else if (e.key === "ArrowUp" && open) {
      e.preventDefault();
      setSelectedIndex((i) => (i > 0 ? i - 1 : results.length - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (open && selectedIndex >= 0 && results[selectedIndex]) {
        addFromPlace(results[selectedIndex]);
      } else {
        addFreeform();
      }
    } else if (e.key === "Escape") {
      setOpen(false);
      inputRef.current?.blur();
    }
  };

  const emoji = (type: ActivityType) => ACTIVITY_ICONS[type] || "📍";

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[hsl(30_6%_62%)]" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => results.length > 0 && setOpen(true)}
          placeholder="Search places or type anything…"
          autoComplete="off"
          className="w-full rounded-xl border border-dashed border-[hsl(30_12%_88%)] bg-white py-3 pl-10 pr-10 text-sm transition-all duration-200 placeholder:text-[hsl(30_6%_72%)] focus:border-[hsl(16_75%_54%)] focus:border-solid focus:outline-none focus:ring-2 focus:ring-[hsl(16_75%_54%)/0.12] focus:shadow-sm"
        />
        {loading && (
          <Loader2 className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[hsl(16_75%_54%)]" />
        )}
        {!loading && query.length > 0 && (
          <button
            onClick={() => { setQuery(""); setResults([]); setOpen(false); }}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[hsl(30_6%_72%)] hover:text-[hsl(30_15%_12%)]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Dropdown */}
      {open && (
        <div className="absolute z-50 mt-1.5 w-full overflow-hidden rounded-xl border border-[hsl(30_12%_90%)] bg-white shadow-xl">
          {results.map((result, index) => (
            <button
              key={result.id + "-" + index}
              onClick={() => addFromPlace(result)}
              className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors ${
                index === selectedIndex
                  ? "bg-[hsl(16_55%_94%)]"
                  : "hover:bg-[hsl(38_25%_97%)]"
              }`}
            >
              <span className="text-base">{emoji(result.type)}</span>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-[hsl(30_15%_12%)]">
                  {result.name}
                </p>
                <p className="truncate text-xs text-[hsl(30_6%_62%)]">
                  {result.displayName.split(",").slice(1, 3).join(",").trim()}
                </p>
              </div>
              <span
                className="rounded-full px-2 py-0.5 text-[10px] font-medium uppercase"
                style={{
                  background: `hsl(${ACTIVITY_COLORS[result.type] || ACTIVITY_COLORS.custom} / 0.1)`,
                  color: `hsl(${ACTIVITY_COLORS[result.type] || ACTIVITY_COLORS.custom})`,
                }}
              >
                {ActivityTypeLabels[result.type]}
              </span>
            </button>
          ))}

          {/* Freeform entry option */}
          {query.trim().length > 0 && (
            <button
              onClick={addFreeform}
              className="flex w-full items-center gap-3 border-t border-[hsl(30_12%_92%)] px-4 py-2.5 text-left text-sm text-[hsl(30_8%_42%)] transition-colors hover:bg-[hsl(38_25%_97%)]"
            >
              <Plus className="h-4 w-4 text-[hsl(16_75%_54%)]" />
              <span>
                Add &quot;<strong>{query.trim()}</strong>&quot; as custom activity
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* ────────────────────────────────────────────────────────
   Expandable Activity Card — inline editing
   ──────────────────────────────────────────────────────── */

interface ActivityCardProps {
  activity: Activity;
  index: number;
  tripId: string;
  dayId: string;
  currency: string;
}

function ActivityCard({ activity, index, tripId, dayId, currency }: ActivityCardProps) {
  const updateActivity = useTripStore((state) => state.updateActivity);
  const deleteActivity = useTripStore((state) => state.deleteActivity);
  const [expanded, setExpanded] = useState(false);
  const [editData, setEditData] = useState({
    startTime: activity.startTime || "",
    duration: activity.duration?.toString() || "",
    cost: activity.cost?.toString() || "",
    notes: activity.notes || "",
  });

  const colorHsl = ACTIVITY_COLORS[activity.type] || ACTIVITY_COLORS.custom;
  const emoji = ACTIVITY_ICONS[activity.type] || "📝";

  const handleSave = () => {
    updateActivity(tripId, dayId, activity.id, {
      startTime: editData.startTime || undefined,
      duration: editData.duration ? parseInt(editData.duration) : undefined,
      cost: editData.cost ? parseFloat(editData.cost) : undefined,
      notes: editData.notes || undefined,
    });
    setExpanded(false);
  };

  return (
    <div className="group relative overflow-hidden rounded-xl bg-white shadow-sm transition-all duration-200 hover:shadow-md">
      {/* Left accent bar */}
      <div
        className="absolute left-0 top-0 bottom-0 w-1 rounded-l-xl"
        style={{ background: `hsl(${colorHsl})` }}
      />

      {/* Main row */}
      <div className="px-4 py-3 pl-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            {/* Order number */}
            <div
              className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
              style={{ background: `hsl(${colorHsl})` }}
            >
              {index + 1}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-base">{emoji}</span>
                <h4 className="text-sm font-semibold tracking-tight">
                  {activity.title}
                </h4>
              </div>

              {/* Metadata row */}
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span
                  className="rounded-full px-2 py-0.5 text-[11px] font-medium"
                  style={{
                    background: `hsl(${colorHsl} / 0.1)`,
                    color: `hsl(${colorHsl})`,
                  }}
                >
                  {ActivityTypeLabels[activity.type]}
                </span>

                {activity.startTime && (
                  <span className="inline-flex items-center gap-1 text-xs text-[hsl(30_8%_42%)]">
                    <Clock className="h-3 w-3" />
                    <span className="font-mono">{formatTime(activity.startTime)}</span>
                    {activity.duration && (
                      <span className="text-[hsl(30_6%_62%)]">
                        · {formatDuration(activity.duration)}
                      </span>
                    )}
                  </span>
                )}
              </div>

              {activity.place && (
                <div className="mt-1 flex items-start gap-1 text-xs text-[hsl(30_8%_42%)]">
                  <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-[hsl(16_75%_54%)]" />
                  <span className="line-clamp-1">{activity.place.name}</span>
                </div>
              )}

              {activity.notes && !expanded && (
                <p className="mt-1 line-clamp-1 text-xs text-[hsl(30_6%_62%)]">
                  {activity.notes}
                </p>
              )}
            </div>
          </div>

          {/* Right: cost + actions */}
          <div className="flex flex-col items-end gap-1.5">
            {activity.cost && activity.cost > 0 && (
              <span className="font-mono text-sm font-semibold text-[hsl(30_15%_12%)]">
                {formatCurrency(activity.cost, currency)}
              </span>
            )}

            <div className="flex items-center gap-0.5">
              <button
                onClick={() => setExpanded(!expanded)}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[hsl(30_6%_62%)] opacity-0 transition-all hover:bg-[hsl(38_25%_95%)] hover:text-[hsl(30_15%_12%)] group-hover:opacity-100"
              >
                {expanded ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                onClick={() => deleteActivity(tripId, dayId, activity.id)}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[hsl(30_6%_62%)] opacity-0 transition-all hover:bg-red-50 hover:text-[hsl(0_72%_55%)] group-hover:opacity-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Expanded inline edit */}
      {expanded && (
        <div className="border-t border-[hsl(30_12%_92%)] bg-[hsl(38_25%_97%)] px-5 py-3">
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-[hsl(30_8%_42%)]">
                Time
              </label>
              <input
                type="time"
                value={editData.startTime}
                onChange={(e) =>
                  setEditData({ ...editData, startTime: e.target.value })
                }
                className="w-full rounded-lg border border-[hsl(30_12%_90%)] bg-white px-2.5 py-1.5 font-mono text-xs focus:border-[hsl(16_75%_54%)] focus:outline-none focus:ring-1 focus:ring-[hsl(16_75%_54%)/0.15]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-[hsl(30_8%_42%)]">
                Duration
              </label>
              <input
                type="number"
                placeholder="min"
                value={editData.duration}
                onChange={(e) =>
                  setEditData({ ...editData, duration: e.target.value })
                }
                className="w-full rounded-lg border border-[hsl(30_12%_90%)] bg-white px-2.5 py-1.5 font-mono text-xs focus:border-[hsl(16_75%_54%)] focus:outline-none focus:ring-1 focus:ring-[hsl(16_75%_54%)/0.15]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-[hsl(30_8%_42%)]">
                Cost
              </label>
              <input
                type="number"
                placeholder="0.00"
                value={editData.cost}
                onChange={(e) =>
                  setEditData({ ...editData, cost: e.target.value })
                }
                className="w-full rounded-lg border border-[hsl(30_12%_90%)] bg-white px-2.5 py-1.5 font-mono text-xs focus:border-[hsl(16_75%_54%)] focus:outline-none focus:ring-1 focus:ring-[hsl(16_75%_54%)/0.15]"
              />
            </div>
          </div>
          <div className="mt-2">
            <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-[hsl(30_8%_42%)]">
              Notes
            </label>
            <textarea
              value={editData.notes}
              onChange={(e) =>
                setEditData({ ...editData, notes: e.target.value })
              }
              placeholder="Add notes…"
              rows={2}
              className="w-full resize-none rounded-lg border border-[hsl(30_12%_90%)] bg-white px-2.5 py-1.5 text-xs focus:border-[hsl(16_75%_54%)] focus:outline-none focus:ring-1 focus:ring-[hsl(16_75%_54%)/0.15]"
            />
          </div>
          <div className="mt-2 flex justify-end">
            <button
              onClick={handleSave}
              className="rounded-lg bg-[hsl(16_75%_54%)] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[hsl(16_75%_48%)]"
            >
              Save
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ────────────────────────────────────────────────────────
   ItineraryTimeline — the day's activity list + inline add bar
   ──────────────────────────────────────────────────────── */

interface ItineraryTimelineProps {
  tripId: string;
  dayId: string;
}

export function ItineraryTimeline({ tripId, dayId }: ItineraryTimelineProps) {
  const trip = useTripStore((state) =>
    state.trips.find((t) => t.id === tripId)
  );
  const day = trip?.days.find((d) => d.id === dayId);
  const getDayTotalCost = useTripStore((state) => state.getDayTotalCost);

  if (!day) return null;

  const sortedActivities = [...day.activities].sort(
    (a, b) => a.order - b.order
  );
  const dayCost = getDayTotalCost(tripId, dayId);

  return (
    <div className="space-y-4">
      {/* Section header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-xl">Today&apos;s plan</h3>
          {dayCost > 0 && (
            <p className="mt-0.5 flex items-center gap-1 text-sm text-[hsl(30_8%_42%)]">
              <Wallet className="h-3.5 w-3.5 text-[hsl(16_75%_54%)]" />
              <span className="font-mono">
                {formatCurrency(dayCost, trip?.currency || "USD")}
              </span>
              <span className="text-[hsl(30_6%_62%)]"> spent today</span>
            </p>
          )}
        </div>
        {sortedActivities.length > 0 && (
          <span className="font-mono text-xs text-[hsl(30_6%_62%)]">
            {sortedActivities.length}{" "}
            {sortedActivities.length === 1 ? "activity" : "activities"}
          </span>
        )}
      </div>

      {/* Activity cards */}
      {sortedActivities.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[hsl(30_12%_90%)] bg-white/60 p-8 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[hsl(16_55%_94%)]">
            <Sparkles className="h-6 w-6 text-[hsl(16_75%_54%)]" />
          </div>
          <p className="font-display text-lg">No activities yet</p>
          <p className="mt-1 max-w-xs text-sm text-[hsl(30_8%_42%)]">
            Search for a place below or type anything to add it to your day.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {sortedActivities.map((activity, index) => (
            <ActivityCard
              key={activity.id}
              activity={activity}
              index={index}
              tripId={tripId}
              dayId={dayId}
              currency={trip?.currency || "USD"}
            />
          ))}
        </div>
      )}

      {/* ─── Inline Add Bar ─── */}
      <InlineAddBar
        tripId={tripId}
        dayId={dayId}
        destinationLat={trip?.destinationLat}
        destinationLng={trip?.destinationLng}
      />
    </div>
  );
}
