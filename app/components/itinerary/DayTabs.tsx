"use client";

import { useTripStore } from "@/app/lib/store";
import { format, parseISO } from "date-fns";
import { Plus, X } from "lucide-react";
import { useEffect } from "react";

interface DayTabsProps {
  tripId: string;
}

export function DayTabs({ tripId }: DayTabsProps) {
  const trip = useTripStore((state) =>
    state.trips.find((t) => t.id === tripId)
  );
  const currentDayId = useTripStore((state) => state.currentDayId);
  const setCurrentDay = useTripStore((state) => state.setCurrentDay);
  const appendDay = useTripStore((state) => state.appendDay);
  const deleteDay = useTripStore((state) => state.deleteDay);

  // Scroll-spy: as the user scrolls, mark the most-visible day as active.
  useEffect(() => {
    if (!trip || trip.days.length === 0) return;

    const sections = trip.days
      .map((d) => document.getElementById(`day-${d.id}`))
      .filter((el): el is HTMLElement => el !== null);

    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort(
            (a, b) =>
              a.boundingClientRect.top - b.boundingClientRect.top
          );
        if (visible.length === 0) return;
        const id = visible[0].target.id.replace(/^day-/, "");
        setCurrentDay(id);
      },
      { rootMargin: "-140px 0px -55% 0px", threshold: 0 }
    );

    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [trip, setCurrentDay]);

  if (!trip || trip.days.length === 0) return null;

  const handleClick = (dayId: string) => {
    setCurrentDay(dayId);
    const el = document.getElementById(`day-${dayId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleAddDay = () => {
    const newId = appendDay(tripId);
    if (newId) {
      // Wait for the new section to mount before scrolling.
      requestAnimationFrame(() => {
        document
          .getElementById(`day-${newId}`)
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
        setCurrentDay(newId);
      });
    }
  };

  const handleRemoveDay = (
    e: React.MouseEvent,
    dayId: string,
    activityCount: number,
    label: string
  ) => {
    e.stopPropagation();
    if (trip.days.length <= 1) return; // safeguard — should be hidden anyway
    if (activityCount > 0) {
      const ok = window.confirm(
        `Remove ${label}? It has ${activityCount} ${
          activityCount === 1 ? "activity" : "activities"
        } that will be deleted.`
      );
      if (!ok) return;
    }
    deleteDay(tripId, dayId);
  };

  const canRemove = trip.days.length > 1;

  return (
    <div className="flex items-stretch gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
      {trip.days.map((day, index) => {
        const isActive = currentDayId === day.id;
        const activityCount = day.activities.length;
        const label = `Day ${index + 1}`;

        return (
          <div
            key={day.id}
            className="group/tab relative"
          >
            <button
              onClick={() => handleClick(day.id)}
              className={`relative flex min-w-[72px] flex-col items-center gap-0.5 rounded-xl px-3 py-2.5 text-center transition-all duration-200 ${
                isActive
                  ? "bg-[hsl(var(--accent))] text-white shadow-sm"
                  : "text-[hsl(var(--text-secondary))] hover:bg-[hsl(var(--bg-secondary))]"
              }`}
            >
              <span
                className={`text-[10px] font-medium uppercase tracking-wider ${
                  isActive ? "text-white/70" : "text-[hsl(var(--text-tertiary))]"
                }`}
              >
                {label}
              </span>
              <span className="text-sm font-semibold">
                {format(parseISO(day.date), "MMM d")}
              </span>
              {activityCount > 0 && (
                <span
                  className={`mt-0.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-[hsl(var(--accent-soft))] text-[hsl(var(--accent))]"
                  }`}
                >
                  {activityCount}
                </span>
              )}
            </button>

            {canRemove && (
              <button
                onClick={(e) =>
                  handleRemoveDay(e, day.id, activityCount, label)
                }
                aria-label={`Remove ${label}`}
                className={`absolute -right-1 -top-1 z-10 flex h-5 w-5 items-center justify-center rounded-full border border-white bg-[hsl(0_72%_55%)] text-white opacity-0 shadow-sm transition-opacity hover:bg-[hsl(0_72%_45%)] focus:opacity-100 group-hover/tab:opacity-100 ${
                  isActive ? "border-[hsl(var(--accent))]" : ""
                }`}
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        );
      })}

      <button
        onClick={handleAddDay}
        aria-label="Add day"
        className="flex min-w-[72px] flex-col items-center justify-center gap-0.5 rounded-xl border border-dashed border-[hsl(var(--border))] px-3 py-2.5 text-[hsl(var(--text-secondary))] transition-all hover:border-[hsl(var(--accent))] hover:bg-[hsl(var(--accent-soft))] hover:text-[hsl(var(--accent))]"
      >
        <Plus className="h-4 w-4" />
        <span className="text-[10px] font-medium uppercase tracking-wider">
          Add day
        </span>
      </button>
    </div>
  );
}
