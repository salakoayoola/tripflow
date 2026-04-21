"use client";

import { useTripStore } from "@/app/lib/store";
import { Button } from "@/app/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/app/components/ui/dialog";
import { Input } from "@/app/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/app/components/ui/select";
import { Activity, ActivityType, ActivityTypeLabels } from "@/app/types";
import { useState, useEffect } from "react";
import { PlaceSearch } from "../places/PlaceSearch";
import { MapPin, ArrowRight } from "lucide-react";

const ACTIVITY_ICONS: Record<string, string> = {
  sightseeing: "🏛️",
  food: "🍽️",
  transport: "🚗",
  accommodation: "🏨",
  shopping: "🛍️",
  entertainment: "🎭",
  outdoor: "🌳",
  custom: "📝",
};

interface ActivityFormProps {
  tripId: string;
  dayId: string;
  activity?: Activity | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ActivityForm({
  tripId,
  dayId,
  activity,
  open,
  onOpenChange,
}: ActivityFormProps) {
  const addActivity = useTripStore((state) => state.addActivity);
  const updateActivity = useTripStore((state) => state.updateActivity);
  const trip = useTripStore((state) =>
    state.trips.find((t) => t.id === tripId)
  );

  const [formData, setFormData] = useState({
    title: "",
    type: ActivityType.SIGHTSEEING,
    startTime: "",
    duration: "",
    notes: "",
    cost: "",
    placeId: "",
    place: undefined as any,
  });

  useEffect(() => {
    if (activity) {
      setFormData({
        title: activity.title,
        type: activity.type,
        startTime: activity.startTime || "",
        duration: activity.duration?.toString() || "",
        notes: activity.notes || "",
        cost: activity.cost?.toString() || "",
        placeId: activity.placeId || "",
        place: activity.place,
      });
    } else {
      setFormData({
        title: "",
        type: ActivityType.SIGHTSEEING,
        startTime: "",
        duration: "",
        notes: "",
        cost: "",
        placeId: "",
        place: undefined,
      });
    }
  }, [activity, open]);

  const handleSubmit = () => {
    if (!formData.title.trim()) return;

    const activityData = {
      dayId,
      title: formData.title,
      type: formData.type,
      startTime: formData.startTime || undefined,
      duration: formData.duration ? parseInt(formData.duration) : undefined,
      notes: formData.notes || undefined,
      cost: formData.cost ? parseFloat(formData.cost) : undefined,
      currency: trip?.currency || "USD",
      placeId: formData.placeId || undefined,
      place: formData.place,
    };

    if (activity) {
      updateActivity(tripId, dayId, activity.id, activityData);
    } else {
      addActivity(tripId, dayId, activityData);
    }

    onOpenChange(false);
  };

  const handlePlaceSelect = (place: any) => {
    setFormData({
      ...formData,
      placeId: place.id,
      place,
      title: formData.title || place.name,
    });
  };

  const isValid = formData.title.trim().length > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden rounded-2xl border-0 p-0 shadow-xl sm:max-w-lg">
        {/* Gradient header */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[hsl(16_75%_54%)] to-[hsl(30_70%_50%)] px-6 pb-6 pt-8">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold text-white">
              {activity ? "Edit activity" : "New activity"}
            </DialogTitle>
            <DialogDescription className="text-white/70">
              {activity
                ? "Update your activity details"
                : "Add something to your day"}
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* Form body */}
        <div className="space-y-4 p-6">
          {/* Activity name */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium uppercase tracking-wider text-[hsl(30_8%_42%)]">
              Activity name
            </label>
            <Input
              placeholder="e.g., Visit Tokyo Tower"
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              className="rounded-xl border-[hsl(30_12%_90%)] bg-[hsl(38_25%_97%)] px-4 py-3 text-sm transition-colors focus-visible:border-[hsl(16_75%_54%)] focus-visible:ring-[hsl(16_75%_54%)/0.2]"
            />
          </div>

          {/* Type selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium uppercase tracking-wider text-[hsl(30_8%_42%)]">
              Type
            </label>
            <Select
              value={formData.type}
              onValueChange={(value) =>
                setFormData({ ...formData, type: value as ActivityType })
              }
            >
              <SelectTrigger className="rounded-xl border-[hsl(30_12%_90%)] bg-[hsl(38_25%_97%)] px-4 py-3 text-sm">
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent className="rounded-xl">
                {Object.values(ActivityType).map((type) => (
                  <SelectItem key={type} value={type}>
                    <span className="inline-flex items-center gap-2">
                      <span>{ACTIVITY_ICONS[type]}</span>
                      {ActivityTypeLabels[type]}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Time + Duration */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium uppercase tracking-wider text-[hsl(30_8%_42%)]">
                Start time
              </label>
              <Input
                type="time"
                value={formData.startTime}
                onChange={(e) =>
                  setFormData({ ...formData, startTime: e.target.value })
                }
                className="rounded-xl border-[hsl(30_12%_90%)] bg-[hsl(38_25%_97%)] px-4 py-3 text-sm font-mono transition-colors focus-visible:border-[hsl(16_75%_54%)] focus-visible:ring-[hsl(16_75%_54%)/0.2]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium uppercase tracking-wider text-[hsl(30_8%_42%)]">
                Duration{" "}
                <span className="normal-case text-[hsl(30_6%_62%)]">(min)</span>
              </label>
              <Input
                type="number"
                placeholder="60"
                value={formData.duration}
                onChange={(e) =>
                  setFormData({ ...formData, duration: e.target.value })
                }
                className="rounded-xl border-[hsl(30_12%_90%)] bg-[hsl(38_25%_97%)] px-4 py-3 text-sm font-mono transition-colors focus-visible:border-[hsl(16_75%_54%)] focus-visible:ring-[hsl(16_75%_54%)/0.2]"
              />
            </div>
          </div>

          {/* Location */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium uppercase tracking-wider text-[hsl(30_8%_42%)]">
              Location
            </label>
            <PlaceSearch onPlaceSelect={handlePlaceSelect} />
            {formData.place && (
              <div className="mt-1.5 flex items-center gap-1.5 rounded-lg bg-[hsl(16_55%_94%)] px-3 py-2 text-sm text-[hsl(16_75%_48%)]">
                <MapPin className="h-3.5 w-3.5" />
                {formData.place.name}
              </div>
            )}
          </div>

          {/* Cost */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium uppercase tracking-wider text-[hsl(30_8%_42%)]">
              Cost <span className="normal-case text-[hsl(30_6%_62%)]">(optional)</span>
            </label>
            <Input
              type="number"
              placeholder="0.00"
              value={formData.cost}
              onChange={(e) =>
                setFormData({ ...formData, cost: e.target.value })
              }
              className="rounded-xl border-[hsl(30_12%_90%)] bg-[hsl(38_25%_97%)] px-4 py-3 text-sm font-mono transition-colors focus-visible:border-[hsl(16_75%_54%)] focus-visible:ring-[hsl(16_75%_54%)/0.2]"
            />
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium uppercase tracking-wider text-[hsl(30_8%_42%)]">
              Notes <span className="normal-case text-[hsl(30_6%_62%)]">(optional)</span>
            </label>
            <Input
              placeholder="Any additional details..."
              value={formData.notes}
              onChange={(e) =>
                setFormData({ ...formData, notes: e.target.value })
              }
              className="rounded-xl border-[hsl(30_12%_90%)] bg-[hsl(38_25%_97%)] px-4 py-3 text-sm transition-colors focus-visible:border-[hsl(16_75%_54%)] focus-visible:ring-[hsl(16_75%_54%)/0.2]"
            />
          </div>
        </div>

        {/* Footer */}
        <DialogFooter className="border-t border-[hsl(30_12%_92%)] bg-[hsl(38_25%_97%)] px-6 py-4">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="rounded-xl"
          >
            Cancel
          </Button>
          <button
            onClick={handleSubmit}
            disabled={!isValid}
            className="inline-flex items-center gap-2 rounded-xl bg-[hsl(16_75%_54%)] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:bg-[hsl(16_75%_48%)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {activity ? "Update" : "Add"} activity
            <ArrowRight className="h-4 w-4" />
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
