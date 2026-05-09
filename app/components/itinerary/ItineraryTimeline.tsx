"use client";

import { useTripStore } from "@/app/lib/store";
import {
  searchPlacesForActivity,
  ActivityPlaceResult,
} from "@/app/lib/nominatim";
import {
  Activity,
  ActivityType,
  ActivityTypeLabels,
  Day,
  Trip,
} from "@/app/types";
import { formatTime, formatDuration, formatCurrency } from "@/app/lib/utils";
import { getActivityStyle } from "@/app/lib/activity-style";
import { useDebounce } from "@/app/hooks/useDebounce";
import { usePlacePhoto } from "@/app/hooks/usePlacePhoto";
import {
  parseDuration,
  getEndTime,
  sumDurations,
  getOverlapMinutes,
} from "@/app/lib/time";
import { TravelChip } from "./TravelChip";
import { format, parseISO } from "date-fns";
import {
  AlertTriangle,
  Check,
  Clock,
  MapPin,
  Wallet,
  GripVertical,
  Trash2,
  Plus,
  Sparkles,
  Loader2,
  Search,
  ChevronDown,
  ChevronUp,
  X,
} from "lucide-react";
import { Fragment, useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCenter,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  sortableKeyboardCoordinates,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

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
  const updateTrip = useTripStore((state) => state.updateTrip);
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
          osmId:
            result.source === "osm" && result.osmType
              ? `${result.osmType}-${result.osmId}`
              : result.id,
          type: result.source === "osm" ? result.osmClass : result.source,
        },
        placeId: result.id,
      });

      // Auto-anchor: trips created via the slim dialog have no destination
      // coords. The first placed activity becomes the anchor so subsequent
      // place searches get proximity bias. Also seed the destination string
      // so the trip header has something to show.
      if (trip && (trip.destinationLat == null || trip.destinationLng == null)) {
        const inferredDest =
          trip.destination && trip.destination.length > 0
            ? trip.destination
            : result.address || result.name;
        updateTrip(tripId, {
          destination: inferredDest,
          destinationLat: result.lat,
          destinationLng: result.lng,
        });
      }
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

  const emoji = (type: ActivityType) => getActivityStyle(type).icon;

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[hsl(var(--text-tertiary))]" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => results.length > 0 && setOpen(true)}
          placeholder="Search places or type anything…"
          autoComplete="off"
          className="w-full rounded-xl border border-dashed border-[hsl(var(--border))] bg-[hsl(var(--bg-elevated))] py-3 pl-10 pr-10 text-sm transition-all duration-200 placeholder:text-[hsl(var(--text-tertiary))] focus:border-[hsl(var(--accent))] focus:border-solid focus:outline-none focus:ring-2 focus:ring-[hsl(var(--accent))/0.12] focus:shadow-sm"
        />
        {loading && (
          <Loader2 className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[hsl(var(--accent))]" />
        )}
        {!loading && query.length > 0 && (
          <button
            onClick={() => { setQuery(""); setResults([]); setOpen(false); }}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[hsl(var(--text-tertiary))] hover:text-[hsl(var(--text-primary))]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Dropdown */}
      {open && (
        <div className="absolute z-50 mt-1.5 w-full overflow-hidden rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--bg-elevated))] shadow-xl">
          {results.map((result, index) => {
            const isAirport = result.source === "airport";
            const rowEmoji = isAirport ? "✈️" : emoji(result.type);
            // For airports, the `name` field is "TIA · Airport Name"; split it
            // so we can show the IATA in mono with prominence.
            const [airportCode, ...rest] = isAirport
              ? result.name.split(" · ")
              : [];
            const airportTitle = isAirport ? rest.join(" · ") : null;
            return (
              <button
                key={result.id + "-" + index}
                onClick={() => addFromPlace(result)}
                className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors ${
                  index === selectedIndex
                    ? "bg-[hsl(var(--accent-soft))]"
                    : "hover:bg-[hsl(var(--bg-secondary))]"
                }`}
              >
                <span className="text-base">{rowEmoji}</span>
                <div className="min-w-0 flex-1">
                  {isAirport ? (
                    <p className="flex items-center gap-2 text-[hsl(var(--text-primary))]">
                      <span className="rounded-md bg-[hsl(215_70%_55%)/0.12] px-1.5 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-[hsl(215_70%_45%)]">
                        {airportCode}
                      </span>
                      <span className="truncate font-medium">{airportTitle}</span>
                    </p>
                  ) : (
                    <p className="font-medium text-[hsl(var(--text-primary))]">
                      {result.name}
                    </p>
                  )}
                  <p className="truncate text-xs text-[hsl(var(--text-tertiary))]">
                    {isAirport
                      ? result.address
                      : result.displayName.split(",").slice(1, 3).join(",").trim()}
                  </p>
                </div>
                {!isAirport && (
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-medium uppercase"
                    style={{
                      background: `hsl(${getActivityStyle(result.type).hsl} / 0.1)`,
                      color: `hsl(${getActivityStyle(result.type).hsl})`,
                    }}
                  >
                    {ActivityTypeLabels[result.type]}
                  </span>
                )}
              </button>
            );
          })}

          {/* Freeform entry option */}
          {query.trim().length > 0 && (
            <button
              onClick={addFreeform}
              className="flex w-full items-center gap-3 border-t border-[hsl(var(--border-subtle))] px-4 py-2.5 text-left text-sm text-[hsl(var(--text-secondary))] transition-colors hover:bg-[hsl(var(--bg-secondary))]"
            >
              <Plus className="h-4 w-4 text-[hsl(var(--accent))]" />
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
  /** Previous activity in the same day (for overlap detection). */
  prevActivity?: Activity;
}

function ActivityCard({
  activity,
  index,
  tripId,
  dayId,
  currency,
  prevActivity,
}: ActivityCardProps) {
  const updateActivity = useTripStore((state) => state.updateActivity);
  const deleteActivity = useTripStore((state) => state.deleteActivity);
  const setFocusedActivity = useTripStore((state) => state.setFocusedActivity);
  const isFocused = useTripStore((state) => state.focusedActivityId === activity.id);
  const [expanded, setExpanded] = useState(false);
  const [typePickerOpen, setTypePickerOpen] = useState(false);
  // Menu is rendered through a portal so it escapes the card's overflow-hidden.
  // Position is pinned to the pill via getBoundingClientRect at open time;
  // any scroll closes it (re-anchoring while open is more code than it's worth).
  const typePillRef = useRef<HTMLButtonElement>(null);
  const typeMenuRef = useRef<HTMLDivElement>(null);
  const [typeMenuPos, setTypeMenuPos] = useState<{ top: number; left: number } | null>(null);
  const [editData, setEditData] = useState({
    startTime: activity.startTime || "",
    duration: activity.duration?.toString() || "",
    cost: activity.cost?.toString() || "",
    notes: activity.notes || "",
  });

  // Close on outside click + on any scroll.
  useEffect(() => {
    if (!typePickerOpen) return;
    function handleClick(e: MouseEvent) {
      const target = e.target as Node;
      if (typePillRef.current?.contains(target)) return;
      if (typeMenuRef.current?.contains(target)) return;
      setTypePickerOpen(false);
    }
    function handleScroll() {
      setTypePickerOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    window.addEventListener("scroll", handleScroll, true);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, [typePickerOpen]);

  const toggleTypePicker = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (typePickerOpen) {
      setTypePickerOpen(false);
      return;
    }
    if (typePillRef.current) {
      const rect = typePillRef.current.getBoundingClientRect();
      setTypeMenuPos({ top: rect.bottom + 4, left: rect.left });
    }
    setTypePickerOpen(true);
  };

  const { hsl: colorHsl, icon: emoji } = getActivityStyle(activity.type);

  // Unsplash thumbnail — null when no key configured or no result.
  // Use the place name only. Earlier we appended the trip destination
  // (e.g., "Skanderbeg Square Tirana") for relevance, but that broke
  // outlier places — e.g., a London Heathrow stop on an Albania trip
  // became "London Heathrow Airport Albania" which returns 0 results.
  // Airport bundle results carry an "IATA · " prefix; strip it.
  const photoQuery = activity.place
    ? activity.place.name.includes(" · ")
      ? activity.place.name.split(" · ").slice(1).join(" · ").trim()
      : activity.place.name.trim()
    : null;
  const photoUrl = usePlacePhoto(photoQuery);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: activity.id });

  const sortableStyle: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 10 : undefined,
  };

  // Live-parsed duration for the preview + save. Null when input is empty
  // OR unparseable; we treat "unparseable" as "no duration" rather than
  // surfacing an error toast — the user can see the preview disappear.
  const parsedDuration = editData.duration
    ? parseDuration(editData.duration)
    : null;
  const previewEndTime =
    editData.startTime && parsedDuration && parsedDuration > 0
      ? getEndTime(editData.startTime, parsedDuration)
      : null;

  const handleSave = () => {
    updateActivity(tripId, dayId, activity.id, {
      startTime: editData.startTime || undefined,
      duration: parsedDuration ?? undefined,
      cost: editData.cost ? parseFloat(editData.cost) : undefined,
      notes: editData.notes || undefined,
    });
    setExpanded(false);
  };

  // Click anywhere on the card body (outside interior buttons) → fly the
  // map to this activity's place. No-op for activities without a place.
  const handleCardClick = () => {
    if (activity.place) setFocusedActivity(activity.id);
  };

  return (
    <div
      ref={setNodeRef}
      style={sortableStyle}
      onClick={handleCardClick}
      className={`group relative overflow-hidden rounded-xl bg-[hsl(var(--bg-elevated))] shadow-sm transition-all duration-200 hover:shadow-md ${
        activity.place ? "cursor-pointer" : ""
      } ${isDragging ? "shadow-lg ring-2 ring-[hsl(var(--accent))/0.25]" : ""} ${
        isFocused && !isDragging
          ? "ring-2 ring-[hsl(var(--accent))/0.55]"
          : ""
      }`}
    >
      {/* Left accent bar */}
      <div
        className="absolute left-0 top-0 bottom-0 w-1 rounded-l-xl"
        style={{ background: `hsl(${colorHsl})` }}
      />

      {/* Main row */}
      <div className="px-4 py-3 pl-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            {/* Drag handle / order number — number swaps to grip on hover */}
            <button
              type="button"
              {...attributes}
              {...listeners}
              onClick={(e) => e.stopPropagation()}
              aria-label={`Reorder ${activity.title}`}
              className="group/handle relative mt-0.5 flex h-6 w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-full text-[11px] font-bold text-white transition-colors active:cursor-grabbing"
              style={{ background: `hsl(${colorHsl})` }}
            >
              <span className="group-hover/handle:opacity-0">{index + 1}</span>
              <GripVertical className="absolute h-3.5 w-3.5 opacity-0 transition-opacity group-hover/handle:opacity-100" />
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-base">{emoji}</span>
                <h4 className="text-sm font-semibold tracking-tight">
                  {activity.title}
                </h4>
              </div>

              {/* Metadata row */}
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <button
                  ref={typePillRef}
                  type="button"
                  onClick={toggleTypePicker}
                  aria-haspopup="menu"
                  aria-expanded={typePickerOpen}
                  aria-label={`Type: ${ActivityTypeLabels[activity.type]}. Click to change.`}
                  className="group/typepill inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium transition-colors"
                  style={{
                    background: `hsl(${colorHsl} / 0.12)`,
                    color: `hsl(${colorHsl})`,
                  }}
                >
                  {ActivityTypeLabels[activity.type]}
                  <ChevronDown className="h-2.5 w-2.5 opacity-0 transition-opacity group-hover/typepill:opacity-70" />
                </button>

                {typePickerOpen && typeMenuPos &&
                  createPortal(
                    <div
                      ref={typeMenuRef}
                      role="menu"
                      className="fixed z-50 w-44 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--bg-elevated))] p-1 shadow-xl"
                      style={{ top: typeMenuPos.top, left: typeMenuPos.left }}
                    >
                      {Object.values(ActivityType).map((t) => {
                        const style = getActivityStyle(t);
                        const selected = t === activity.type;
                        return (
                          <button
                            key={t}
                            role="menuitem"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (t !== activity.type) {
                                updateActivity(tripId, dayId, activity.id, { type: t });
                              }
                              setTypePickerOpen(false);
                            }}
                            className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                              selected
                                ? "bg-[hsl(var(--bg-secondary))]"
                                : "hover:bg-[hsl(var(--bg-secondary))]"
                            }`}
                          >
                            <span className="w-4 text-center text-sm">{style.icon}</span>
                            <span
                              className="flex-1"
                              style={{
                                color: selected
                                  ? `hsl(${style.hsl})`
                                  : "hsl(var(--text-primary))",
                              }}
                            >
                              {ActivityTypeLabels[t]}
                            </span>
                            {selected && (
                              <Check
                                className="h-3 w-3"
                                style={{ color: `hsl(${style.hsl})` }}
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>,
                    document.body
                  )}

                {activity.startTime && (
                  <span className="inline-flex items-center gap-1 text-xs text-[hsl(var(--text-secondary))]">
                    <Clock className="h-3 w-3" />
                    <span className="font-mono">
                      {formatTime(activity.startTime)}
                      {activity.duration && activity.duration > 0 && (
                        <>
                          <span className="mx-1 text-[hsl(var(--text-tertiary))]">→</span>
                          {formatTime(getEndTime(activity.startTime, activity.duration))}
                        </>
                      )}
                    </span>
                    {activity.duration && activity.duration > 0 && (
                      <span className="text-[hsl(var(--text-tertiary))]">
                        · {formatDuration(activity.duration)}
                      </span>
                    )}
                  </span>
                )}

                {(() => {
                  const overlap = prevActivity
                    ? getOverlapMinutes(prevActivity, activity)
                    : null;
                  if (overlap === null || overlap <= 0) return null;
                  return (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[hsl(0_72%_55%)/0.1] px-2 py-0.5 text-[10px] font-medium text-[hsl(0_72%_45%)]">
                      <AlertTriangle className="h-3 w-3" />
                      Overlaps prev by {formatDuration(overlap)}
                    </span>
                  );
                })()}
              </div>

              {activity.place && (
                <div className="mt-1 flex items-start gap-1 text-xs text-[hsl(var(--text-secondary))]">
                  <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-[hsl(var(--accent))]" />
                  <span className="line-clamp-1">{activity.place.name}</span>
                </div>
              )}

              {activity.notes && !expanded && (
                <p className="mt-1 line-clamp-1 text-xs text-[hsl(var(--text-tertiary))]">
                  {activity.notes}
                </p>
              )}
            </div>
          </div>

          {/* Right: photo + cost + actions */}
          <div className="flex items-start gap-3">
            {photoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photoUrl}
                alt=""
                loading="lazy"
                className="h-14 w-14 shrink-0 rounded-lg object-cover ring-1 ring-[hsl(var(--border-subtle))]"
              />
            )}
            <div className="flex flex-col items-end gap-1.5">
              {activity.cost && activity.cost > 0 && (
                <span className="font-mono text-sm font-semibold text-[hsl(var(--text-primary))]">
                  {formatCurrency(activity.cost, currency)}
                </span>
              )}

              <div className="flex items-center gap-0.5">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setExpanded(!expanded);
                  }}
                  aria-label={expanded ? "Collapse" : "Edit details"}
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-[hsl(var(--text-tertiary))] opacity-0 transition-all hover:bg-[hsl(var(--bg-secondary))] hover:text-[hsl(var(--text-primary))] group-hover:opacity-100"
                >
                  {expanded ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteActivity(tripId, dayId, activity.id);
                  }}
                  aria-label={`Delete ${activity.title}`}
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-[hsl(var(--text-tertiary))] opacity-0 transition-all hover:bg-red-50 hover:text-[hsl(0_72%_55%)] group-hover:opacity-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Expanded inline edit */}
      {expanded && (
        <div className="border-t border-[hsl(var(--border-subtle))] bg-[hsl(var(--bg-secondary))] px-5 py-3">
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-[10px] font-medium uppercase tracking-[0.12em] text-[hsl(var(--text-secondary))]">
                Starts
              </label>
              <input
                type="time"
                value={editData.startTime}
                onChange={(e) =>
                  setEditData({ ...editData, startTime: e.target.value })
                }
                className="w-full rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--bg-elevated))] px-2.5 py-1.5 font-mono text-xs focus:border-[hsl(var(--accent))] focus:outline-none focus:ring-1 focus:ring-[hsl(var(--accent))/0.15]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-medium uppercase tracking-[0.12em] text-[hsl(var(--text-secondary))]">
                Duration
              </label>
              <input
                type="text"
                inputMode="text"
                placeholder="90 or 1h30"
                value={editData.duration}
                onChange={(e) =>
                  setEditData({ ...editData, duration: e.target.value })
                }
                className="w-full rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--bg-elevated))] px-2.5 py-1.5 font-mono text-xs focus:border-[hsl(var(--accent))] focus:outline-none focus:ring-1 focus:ring-[hsl(var(--accent))/0.15]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-medium uppercase tracking-[0.12em] text-[hsl(var(--text-secondary))]">
                Cost
              </label>
              <input
                type="number"
                placeholder="0.00"
                value={editData.cost}
                onChange={(e) =>
                  setEditData({ ...editData, cost: e.target.value })
                }
                className="w-full rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--bg-elevated))] px-2.5 py-1.5 font-mono text-xs focus:border-[hsl(var(--accent))] focus:outline-none focus:ring-1 focus:ring-[hsl(var(--accent))/0.15]"
              />
            </div>
          </div>
          {/* Live preview: end time + parsed duration */}
          {(previewEndTime || (parsedDuration && parsedDuration > 0)) && (
            <div className="mt-1.5 flex items-center gap-3 text-[10px] font-medium uppercase tracking-[0.12em] text-[hsl(var(--text-secondary))]">
              {previewEndTime && (
                <span>
                  <span className="text-[hsl(var(--text-tertiary))]">Ends at</span>{" "}
                  <span className="font-mono normal-case tracking-normal text-[hsl(var(--text-primary))]">
                    {formatTime(previewEndTime)}
                  </span>
                </span>
              )}
              {parsedDuration && parsedDuration > 0 && !previewEndTime && (
                <span>
                  <span className="text-[hsl(var(--text-tertiary))]">Parsed</span>{" "}
                  <span className="font-mono normal-case tracking-normal text-[hsl(var(--text-primary))]">
                    {formatDuration(parsedDuration)}
                  </span>
                </span>
              )}
            </div>
          )}
          <div className="mt-2">
            <label className="mb-1 block text-[10px] font-medium uppercase tracking-wider text-[hsl(var(--text-secondary))]">
              Notes
            </label>
            <textarea
              value={editData.notes}
              onChange={(e) =>
                setEditData({ ...editData, notes: e.target.value })
              }
              placeholder="Add notes…"
              rows={2}
              className="w-full resize-none rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--bg-elevated))] px-2.5 py-1.5 text-xs focus:border-[hsl(var(--accent))] focus:outline-none focus:ring-1 focus:ring-[hsl(var(--accent))/0.15]"
            />
          </div>
          <div className="mt-2 flex justify-end">
            <button
              onClick={handleSave}
              className="rounded-lg bg-[hsl(var(--accent))] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[hsl(var(--accent-hover))]"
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
   DaySection — one day's heading + sortable activity list
   with travel-time chips between consecutive placed stops
   ──────────────────────────────────────────────────────── */

interface DaySectionProps {
  trip: Trip;
  day: Day;
  dayIndex: number;
}

function DaySection({ trip, day, dayIndex }: DaySectionProps) {
  const reorderActivities = useTripStore((state) => state.reorderActivities);
  const updateActivity = useTripStore((state) => state.updateActivity);
  const getDayTotalCost = useTripStore((state) => state.getDayTotalCost);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const sorted = [...day.activities].sort((a, b) => a.order - b.order);
  const dayCost = getDayTotalCost(trip.id, day.id);
  const dayDuration = sumDurations(sorted);
  const currency = trip.currency || "USD";

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const ids = sorted.map((a) => a.id);
    const oldIndex = ids.indexOf(active.id as string);
    const newIndex = ids.indexOf(over.id as string);
    if (oldIndex === -1 || newIndex === -1) return;
    reorderActivities(trip.id, day.id, arrayMove(ids, oldIndex, newIndex));
  };

  return (
    <section
      id={`day-${day.id}`}
      className="scroll-mt-32 space-y-3"
    >
      {/* Day header */}
      <header className="flex items-end justify-between gap-3 border-b border-[hsl(var(--border))] pb-2">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-[hsl(var(--text-tertiary))]">
            Day {dayIndex + 1}
          </p>
          <h3 className="font-display text-2xl leading-tight">
            {format(parseISO(day.date), "EEEE, MMM d")}
          </h3>
        </div>
        <div className="flex shrink-0 items-center gap-3 pb-1 text-xs text-[hsl(var(--text-secondary))]">
          {sorted.length > 0 && (
            <span className="font-mono text-[hsl(var(--text-secondary))]">
              {sorted.length}{" "}
              {sorted.length === 1 ? "stop" : "stops"}
            </span>
          )}
          {dayDuration > 0 && (
            <span className="inline-flex items-center gap-1 font-mono text-[hsl(var(--text-secondary))]">
              <Clock className="h-3 w-3 text-[hsl(var(--accent))]" />
              {formatDuration(dayDuration)}
            </span>
          )}
          {dayCost > 0 && (
            <span className="inline-flex items-center gap-1 font-mono text-[hsl(var(--text-secondary))]">
              <Wallet className="h-3 w-3 text-[hsl(var(--accent))]" />
              {formatCurrency(dayCost, currency)}
            </span>
          )}
        </div>
      </header>

      {/* Activities + travel chips */}
      {sorted.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[hsl(var(--border))] bg-[hsl(var(--bg-secondary))/0.6] px-5 py-4 text-sm text-[hsl(var(--text-secondary))]">
          Nothing planned yet — search below to add the first stop.
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={sorted.map((a) => a.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-2">
              {sorted.map((activity, index) => {
                const next = sorted[index + 1];
                const prev = index > 0 ? sorted[index - 1] : undefined;
                const showChip = !!(next && activity.place && next.place);
                return (
                  <Fragment key={activity.id}>
                    <ActivityCard
                      activity={activity}
                      index={index}
                      tripId={trip.id}
                      dayId={day.id}
                      currency={currency}
                      prevActivity={prev}
                    />
                    {showChip && (
                      <TravelChip
                        from={activity.place!}
                        to={next!.place!}
                        mode={activity.transitMode}
                        onModeChange={(m) =>
                          updateActivity(trip.id, day.id, activity.id, {
                            transitMode: m ?? undefined,
                          })
                        }
                      />
                    )}
                  </Fragment>
                );
              })}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {/* Inline add bar — one per day */}
      <InlineAddBar
        tripId={trip.id}
        dayId={day.id}
        destinationLat={trip.destinationLat}
        destinationLng={trip.destinationLng}
      />
    </section>
  );
}

/* ────────────────────────────────────────────────────────
   ItineraryTimeline — continuous multi-day view
   ──────────────────────────────────────────────────────── */

interface ItineraryTimelineProps {
  tripId: string;
}

export function ItineraryTimeline({ tripId }: ItineraryTimelineProps) {
  const trip = useTripStore((state) =>
    state.trips.find((t) => t.id === tripId)
  );

  if (!trip) return null;

  if (trip.days.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[hsl(var(--border))] bg-[hsl(var(--bg-secondary))/0.6] p-10 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[hsl(var(--accent-soft))]">
          <Sparkles className="h-6 w-6 text-[hsl(var(--accent))]" />
        </div>
        <p className="font-display text-lg">No days yet</p>
        <p className="mt-1 max-w-xs text-sm text-[hsl(var(--text-secondary))]">
          Add a day to start planning your trip.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-10 pb-[60vh]">
      {trip.days.map((day, index) => (
        <DaySection key={day.id} trip={trip} day={day} dayIndex={index} />
      ))}
    </div>
  );
}
