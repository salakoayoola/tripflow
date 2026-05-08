"use client";

import { useEffect, useRef, useState } from "react";
import {
  getRouteSegment,
  formatTravelDuration,
  RouteSegment,
  TransitMode,
} from "@/app/lib/routing";
import { Place } from "@/app/types";
import { Check, ChevronDown } from "lucide-react";

const TRANSIT_EMOJI: Record<TransitMode, string> = {
  walking: "🚶",
  cycling: "🚲",
  driving: "🚗",
  flight: "✈️",
};

const TRANSIT_LABEL: Record<TransitMode, string> = {
  walking: "Walk",
  cycling: "Bike",
  driving: "Drive",
  flight: "Flight",
};

const ALL_MODES: TransitMode[] = ["walking", "cycling", "driving", "flight"];

function formatKm(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  if (km < 10) return `${km.toFixed(1)} km`;
  return `${Math.round(km)} km`;
}

interface TravelChipProps {
  from: Place;
  to: Place;
  /** User-chosen mode for this segment. Undefined = auto-infer. */
  mode?: TransitMode;
  /** Persist a new override (or null to clear back to auto). */
  onModeChange?: (mode: TransitMode | null) => void;
}

export function TravelChip({ from, to, mode, onModeChange }: TravelChipProps) {
  const [segment, setSegment] = useState<RouteSegment | null>(null);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    setSegment(null);
    getRouteSegment(from.lat, from.lng, to.lat, to.lng, mode).then((seg) => {
      if (!cancelled) setSegment(seg);
    });
    return () => {
      cancelled = true;
    };
  }, [from.lat, from.lng, to.lat, to.lng, mode]);

  // Close picker on outside click.
  useEffect(() => {
    if (!open) return;
    function handle(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [open]);

  const isOverridden = !!mode;
  const displayMode = segment?.mode ?? mode ?? "walking";

  return (
    <div
      ref={containerRef}
      className="ml-3 flex items-center gap-2 border-l border-dashed border-[hsl(var(--border))] py-1.5 pl-4"
    >
      {segment ? (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (onModeChange) setOpen((o) => !o);
            }}
            className={`group/chip inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
              isOverridden
                ? "bg-[hsl(var(--accent-soft))] text-[hsl(var(--accent))] ring-1 ring-[hsl(var(--accent))/0.25]"
                : "bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-secondary))] hover:bg-[hsl(var(--bg-elevated))]"
            } ${onModeChange ? "cursor-pointer" : "cursor-default"}`}
            aria-haspopup={onModeChange ? "menu" : undefined}
            aria-expanded={open}
            aria-label={
              onModeChange
                ? `Transit mode: ${TRANSIT_LABEL[displayMode]}. Click to change.`
                : `Transit mode: ${TRANSIT_LABEL[displayMode]}`
            }
          >
            <span aria-hidden>{TRANSIT_EMOJI[displayMode]}</span>
            {TRANSIT_LABEL[displayMode]}
            {onModeChange && (
              <ChevronDown className="h-3 w-3 opacity-0 transition-opacity group-hover/chip:opacity-100" />
            )}
          </button>
          <span className="font-mono text-[11px] text-[hsl(var(--text-secondary))]">
            {formatTravelDuration(segment.durationSeconds)}
            <span className="mx-1.5 text-[hsl(var(--border-subtle))]">·</span>
            {formatKm(segment.distanceKm)}
          </span>

          {open && onModeChange && (
            <div
              role="menu"
              className="absolute z-40 mt-9 -translate-x-3 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--bg-elevated))] p-1 shadow-xl"
            >
              {ALL_MODES.map((m) => {
                const selected = m === mode;
                return (
                  <button
                    key={m}
                    role="menuitem"
                    onClick={(e) => {
                      e.stopPropagation();
                      onModeChange(m);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-xs transition-colors ${
                      selected
                        ? "bg-[hsl(var(--accent-soft))] text-[hsl(var(--accent))]"
                        : "text-[hsl(var(--text-primary))] hover:bg-[hsl(var(--bg-secondary))]"
                    }`}
                  >
                    <span className="w-4 text-base">{TRANSIT_EMOJI[m]}</span>
                    <span className="flex-1">{TRANSIT_LABEL[m]}</span>
                    {selected && <Check className="h-3 w-3" />}
                  </button>
                );
              })}
              <div className="my-1 h-px bg-[hsl(var(--border-subtle))]" />
              <button
                role="menuitem"
                onClick={(e) => {
                  e.stopPropagation();
                  onModeChange(null);
                  setOpen(false);
                }}
                disabled={!isOverridden}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-xs text-[hsl(var(--text-secondary))] transition-colors hover:bg-[hsl(var(--bg-secondary))] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span className="w-4 text-center text-[hsl(var(--text-tertiary))]">↺</span>
                <span className="flex-1">Auto</span>
              </button>
            </div>
          )}
        </>
      ) : (
        <span className="font-mono text-[11px] text-[hsl(var(--border))]">…</span>
      )}
    </div>
  );
}
