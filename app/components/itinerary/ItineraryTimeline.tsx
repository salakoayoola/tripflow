"use client";

import { useTripStore } from "@/app/lib/store";
import { Button } from "@/app/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/app/components/ui/card";
import { Activity, ActivityTypeLabels, ActivityTypeColors } from "@/app/types";
import { formatTime, formatDuration, formatCurrency } from "@/app/lib/utils";
import { Clock, MapPin, DollarSign, GripVertical, Trash2, Edit } from "lucide-react";
import { useState } from "react";
import { ActivityForm } from "./ActivityForm";

interface ItineraryTimelineProps {
  tripId: string;
  dayId: string;
}

export function ItineraryTimeline({ tripId, dayId }: ItineraryTimelineProps) {
  const trip = useTripStore((state) => state.trips.find((t) => t.id === tripId));
  const day = trip?.days.find((d) => d.id === dayId);
  const deleteActivity = useTripStore((state) => state.deleteActivity);
  const getDayTotalCost = useTripStore((state) => state.getDayTotalCost);

  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  if (!day) return null;

  const sortedActivities = [...day.activities].sort((a, b) => a.order - b.order);
  const dayCost = getDayTotalCost(tripId, dayId);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Day&apos;s Activities</h3>
          {dayCost > 0 && (
            <p className="text-sm text-stone-600">
              Total: {formatCurrency(dayCost, trip?.currency || "USD")}
            </p>
          )}
        </div>
        <Button onClick={() => setIsFormOpen(true)}>Add Activity</Button>
      </div>

      {sortedActivities.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="text-stone-500">No activities yet</p>
            <p className="text-sm text-stone-400">
              Add your first activity to get started
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {sortedActivities.map((activity, index) => (
            <ActivityCard
              key={activity.id}
              activity={activity}
              isFirst={index === 0}
              isLast={index === sortedActivities.length - 1}
              onEdit={() => {
                setEditingActivity(activity);
                setIsFormOpen(true);
              }}
              onDelete={() => deleteActivity(tripId, dayId, activity.id)}
              currency={trip?.currency || "USD"}
            />
          ))}
        </div>
      )}

      <ActivityForm
        tripId={tripId}
        dayId={dayId}
        activity={editingActivity}
        open={isFormOpen}
        onOpenChange={(open) => {
          setIsFormOpen(open);
          if (!open) setEditingActivity(null);
        }}
      />
    </div>
  );
}

interface ActivityCardProps {
  activity: Activity;
  isFirst: boolean;
  isLast: boolean;
  onEdit: () => void;
  onDelete: () => void;
  currency: string;
}

function ActivityCard({
  activity,
  isFirst,
  isLast,
  onEdit,
  onDelete,
  currency,
}: ActivityCardProps) {
  return (
    <Card className="group relative">
      <div
        className={`absolute left-0 top-0 bottom-0 w-1 rounded-l-lg ${
          ActivityTypeColors[activity.type]
        }`}
      />
      <CardHeader className="pb-2 pt-4">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-1 cursor-grab opacity-0 group-hover:opacity-50">
              <GripVertical className="h-5 w-5 text-stone-400" />
            </div>
            <div>
              <CardTitle className="text-base">{activity.title}</CardTitle>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-stone-600">
                <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs">
                  {ActivityTypeLabels[activity.type]}
                </span>
                {activity.startTime && (
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {formatTime(activity.startTime)}
                    {activity.duration && (
                      <span className="text-stone-400">
                        ({formatDuration(activity.duration)})
                      </span>
                    )}
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onEdit}>
              <Edit className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-red-500"
              onClick={onDelete}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      {(activity.place || activity.notes || activity.cost) && (
        <CardContent className="pt-0">
          {activity.place && (
            <div className="mb-2 flex items-start gap-1 text-sm text-stone-600">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{activity.place.address}</span>
            </div>
          )}
          {activity.notes && (
            <p className="mb-2 text-sm text-stone-600">{activity.notes}</p>
          )}
          {activity.cost && activity.cost > 0 && (
            <div className="flex items-center gap-1 text-sm font-medium text-stone-700">
              <DollarSign className="h-4 w-4" />
              {formatCurrency(activity.cost, currency)}
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}
