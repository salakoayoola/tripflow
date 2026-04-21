"use client";

import { useTripStore } from "@/app/lib/store";
import { format, parseISO } from "date-fns";

interface DayTabsProps {
  tripId: string;
}

export function DayTabs({ tripId }: DayTabsProps) {
  const trip = useTripStore((state) =>
    state.trips.find((t) => t.id === tripId)
  );
  const currentDayId = useTripStore((state) => state.currentDayId);
  const setCurrentDay = useTripStore((state) => state.setCurrentDay);

  if (!trip || trip.days.length === 0) return null;

  return (
    <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
      {trip.days.map((day, index) => {
        const isActive = currentDayId === day.id;
        const activityCount = day.activities.length;

        return (
          <button
            key={day.id}
            onClick={() => setCurrentDay(day.id)}
            className={`group relative flex min-w-[72px] flex-col items-center gap-0.5 rounded-xl px-3 py-2.5 text-center transition-all duration-200 ${
              isActive
                ? "bg-[hsl(16_75%_54%)] text-white shadow-sm"
                : "text-[hsl(30_8%_42%)] hover:bg-[hsl(38_25%_95%)]"
            }`}
          >
            <span
              className={`text-[10px] font-medium uppercase tracking-wider ${
                isActive ? "text-white/70" : "text-[hsl(30_6%_62%)]"
              }`}
            >
              Day {index + 1}
            </span>
            <span className="text-sm font-semibold">
              {format(parseISO(day.date), "MMM d")}
            </span>
            {activityCount > 0 && (
              <span
                className={`mt-0.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-[hsl(16_55%_94%)] text-[hsl(16_75%_54%)]"
                }`}
              >
                {activityCount}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
