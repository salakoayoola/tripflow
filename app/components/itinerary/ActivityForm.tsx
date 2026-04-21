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
  const trip = useTripStore((state) => state.trips.find((t) => t.id === tripId));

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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{activity ? "Edit Activity" : "Add Activity"}</DialogTitle>
          <DialogDescription>
            {activity
              ? "Update your activity details"
              : "Add a new activity to your itinerary"}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Activity Name</label>
            <Input
              placeholder="e.g., Visit Tokyo Tower"
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Type</label>
            <Select
              value={formData.type}
              onValueChange={(value) =>
                setFormData({ ...formData, type: value as ActivityType })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                {Object.values(ActivityType).map((type) => (
                  <SelectItem key={type} value={type}>
                    {ActivityTypeLabels[type]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Start Time</label>
              <Input
                type="time"
                value={formData.startTime}
                onChange={(e) =>
                  setFormData({ ...formData, startTime: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Duration (min)</label>
              <Input
                type="number"
                placeholder="60"
                value={formData.duration}
                onChange={(e) =>
                  setFormData({ ...formData, duration: e.target.value })
                }
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Location</label>
            <PlaceSearch onPlaceSelect={handlePlaceSelect} />
            {formData.place && (
              <p className="text-sm text-stone-600">
                Selected: {formData.place.name}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Cost</label>
            <Input
              type="number"
              placeholder="0.00"
              value={formData.cost}
              onChange={(e) =>
                setFormData({ ...formData, cost: e.target.value })
              }
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Notes</label>
            <Input
              placeholder="Any additional details..."
              value={formData.notes}
              onChange={(e) =>
                setFormData({ ...formData, notes: e.target.value })
              }
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit}>
            {activity ? "Update" : "Add"} Activity
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
