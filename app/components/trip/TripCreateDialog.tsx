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
  ArrowRight,
  Loader2,
  MapPin,
  Search,
} from "lucide-react";
import { useState, useEffect, useRef, useCallback } from "react";
import { format, addDays } from "date-fns";
import { useRouter } from "next/navigation";
import { useDebounce } from "@/app/hooks/useDebounce";

/* ─── Smart destination input — autocomplete ──────────── */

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
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[hsl(var(--text-tertiary))]" />
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => results.length > 0 && setOpen(true)}
          placeholder="Search cities, countries, regions…"
          autoComplete="off"
          className="w-full rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--bg-secondary))] py-3 pl-10 pr-10 text-sm transition-all duration-200 placeholder:text-[hsl(var(--text-tertiary))] focus:border-[hsl(var(--accent))] focus:outline-none focus:ring-2 focus:ring-[hsl(var(--accent))/0.15]"
        />
        {loading && (
          <Loader2 className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[hsl(var(--accent))]" />
        )}
      </div>

      {open && results.length > 0 && (
        <div className="absolute z-50 mt-1.5 w-full overflow-hidden rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--bg-elevated))] shadow-xl">
          {results.map((result, index) => (
            <button
              key={result.id}
              onClick={() => handleSelect(result)}
              className={`flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition-colors ${
                index === selectedIndex
                  ? "bg-[hsl(var(--accent-soft))]"
                  : "hover:bg-[hsl(var(--bg-secondary))]"
              }`}
            >
              <span className="text-base">{getTypeIcon(result.type)}</span>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-[hsl(var(--text-primary))]">
                  {result.name}
                </p>
                <p className="truncate text-xs text-[hsl(var(--text-tertiary))]">
                  {result.country}
                  {result.type !== "country" && result.country !== result.name
                    ? ` · ${result.type}`
                    : ""}
                </p>
              </div>
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[hsl(var(--text-tertiary))]" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─── Create Trip Dialog ────────────────────────────────── */

interface TripCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TripCreateDialog({
  open,
  onOpenChange,
}: TripCreateDialogProps) {
  const createTrip = useTripStore((state) => state.createTrip);
  const router = useRouter();

  const [tripName, setTripName] = useState("");
  const [destination, setDestination] = useState("");
  const [selectedDest, setSelectedDest] = useState<DestinationResult | null>(
    null
  );
  const [startDate, setStartDate] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!open) {
      setTripName("");
      setDestination("");
      setSelectedDest(null);
      setStartDate("");
      setCreating(false);
    }
  }, [open]);

  useEffect(() => {
    if (selectedDest && !tripName) {
      setTripName(`Trip to ${selectedDest.name}`);
    }
  }, [selectedDest, tripName]);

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
      destination,
      destinationLat: selectedDest?.lat,
      destinationLng: selectedDest?.lng,
      startDate,
      currency: "USD",
    });

    if (tripId) {
      router.push(`/trip/${tripId}`);
    }

    onOpenChange(false);
  };

  const isValid = destination.trim().length > 0 && startDate;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden rounded-2xl border-0 p-0 shadow-2xl sm:max-w-md">
        <div className="relative overflow-hidden bg-gradient-to-br from-[hsl(var(--accent))] to-[hsl(30_70%_50%)] px-6 pb-5 pt-6 noise">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-white">
              Where to next?
            </DialogTitle>
          </DialogHeader>
        </div>

        <div className="space-y-5 p-6">
          <div className="space-y-1.5">
            <label className="text-xs font-medium uppercase tracking-wider text-[hsl(var(--text-secondary))]">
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

          <div className="space-y-1.5">
            <label className="text-xs font-medium uppercase tracking-wider text-[hsl(var(--text-secondary))]">
              Trip name{" "}
              <span className="normal-case text-[hsl(var(--text-tertiary))]">
                (auto-filled)
              </span>
            </label>
            <input
              type="text"
              value={tripName}
              onChange={(e) => setTripName(e.target.value)}
              placeholder="Trip to..."
              className="w-full rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--bg-secondary))] px-4 py-3 text-sm transition-all placeholder:text-[hsl(var(--text-tertiary))] focus:border-[hsl(var(--accent))] focus:outline-none focus:ring-2 focus:ring-[hsl(var(--accent))/0.15]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium uppercase tracking-wider text-[hsl(var(--text-secondary))]">
              When?
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              min={format(new Date(), "yyyy-MM-dd")}
              className="w-full rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--bg-secondary))] px-4 py-3 text-sm transition-all focus:border-[hsl(var(--accent))] focus:outline-none focus:ring-2 focus:ring-[hsl(var(--accent))/0.15]"
            />
            <p className="text-[11px] text-[hsl(var(--text-tertiary))]">
              You can adjust trip length later. We&apos;ll start with 4 days.
            </p>
          </div>
        </div>

        <div className="border-t border-[hsl(var(--border-subtle))] bg-[hsl(var(--bg-secondary))] px-6 py-4">
          <button
            onClick={handleCreate}
            disabled={!isValid || creating}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[hsl(var(--accent))] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[hsl(var(--accent-hover))] hover:shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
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
