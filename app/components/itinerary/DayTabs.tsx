"use client";

import { useTripStore } from "@/app/lib/store";
import { Tabs, TabsList, TabsTrigger } from "@/app/components/ui/tabs";
import { format, parseISO } from "date-fns";

interface DayTabsProps {
  tripId: string;
}

export function DayTabs({ tripId }: DayTabsProps) {
  const trip = useTripStore((state) => state.trips.find((t) => t.id === tripId));
  const currentDayId = useTripStore((state) => state.currentDayId);
  const setCurrentDay = useTripStore((state) => state.setCurrentDay);

  if (!trip || trip.days.length === 0) return null;

  return (
    <Tabs value={currentDayId || undefined} onValueChange={setCurrentDay}>
      <TabsList className="w-full justify-start overflow-x-auto">
        {trip.days.map((day, index) => (
          <TabsTrigger key={day.id} value={day.id} className="min-w-[100px]">
            <div className="flex flex-col items-center">
              <span className="text-xs text-stone-500">Day {index + 1}</span>
              <span className="text-sm font-medium">
                {format(parseISO(day.date), "MMM d")}
              </span>
            </div>
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
