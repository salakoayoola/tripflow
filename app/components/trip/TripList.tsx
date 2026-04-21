"use client";

import { useTripStore } from "@/app/lib/store";
import { Button } from "@/app/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/app/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/app/components/ui/dialog";
import { Input } from "@/app/components/ui/input";
import { Plus, MapPin, Calendar, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { format, differenceInDays } from "date-fns";
import { Trip } from "@/app/types";

export function TripList() {
  const trips = useTripStore((state) => state.trips);
  const createTrip = useTripStore((state) => state.createTrip);
  const deleteTrip = useTripStore((state) => state.deleteTrip);

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newTrip, setNewTrip] = useState({
    title: "",
    destination: "",
    startDate: "",
    endDate: "",
    budget: "",
    currency: "USD",
  });

  const handleCreateTrip = () => {
    if (!newTrip.title || !newTrip.destination || !newTrip.startDate || !newTrip.endDate) return;

    createTrip({
      title: newTrip.title,
      destination: newTrip.destination,
      startDate: newTrip.startDate,
      endDate: newTrip.endDate,
      budget: newTrip.budget ? parseFloat(newTrip.budget) : undefined,
      currency: newTrip.currency,
    });

    setNewTrip({
      title: "",
      destination: "",
      startDate: "",
      endDate: "",
      budget: "",
      currency: "USD",
    });
    setIsDialogOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">My Trips</h1>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              New Trip
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Trip</DialogTitle>
              <DialogDescription>Plan your next adventure</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Trip Name</label>
                <Input
                  placeholder="e.g., Summer in Japan"
                  value={newTrip.title}
                  onChange={(e) => setNewTrip({ ...newTrip, title: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Destination</label>
                <Input
                  placeholder="e.g., Tokyo, Japan"
                  value={newTrip.destination}
                  onChange={(e) =>
                    setNewTrip({ ...newTrip, destination: e.target.value })
                  }
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Start Date</label>
                  <Input
                    type="date"
                    value={newTrip.startDate}
                    onChange={(e) =>
                      setNewTrip({ ...newTrip, startDate: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">End Date</label>
                  <Input
                    type="date"
                    value={newTrip.endDate}
                    onChange={(e) =>
                      setNewTrip({ ...newTrip, endDate: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Budget (Optional)</label>
                  <Input
                    type="number"
                    placeholder="5000"
                    value={newTrip.budget}
                    onChange={(e) =>
                      setNewTrip({ ...newTrip, budget: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Currency</label>
                  <Input
                    placeholder="USD"
                    value={newTrip.currency}
                    onChange={(e) =>
                      setNewTrip({ ...newTrip, currency: e.target.value })
                    }
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateTrip}>Create Trip</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {trips.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="mb-4 rounded-full bg-stone-100 p-6">
            <MapPin className="h-12 w-12 text-stone-400" />
          </div>
          <h3 className="mb-2 text-xl font-semibold">No trips yet</h3>
          <p className="mb-6 max-w-sm text-stone-500">
            Start planning your next adventure by creating a new trip.
          </p>
          <Button onClick={() => setIsDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Create Your First Trip
          </Button>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {trips.map((trip) => (
            <TripCard key={trip.id} trip={trip} onDelete={deleteTrip} />
          ))}
        </div>
      )}
    </div>
  );
}

function TripCard({ trip, onDelete }: { trip: Trip; onDelete: (id: string) => void }) {
  const daysCount = differenceInDays(new Date(trip.endDate), new Date(trip.startDate)) + 1;
  const totalCost = trip.days.reduce(
    (total, day) =>
      total + day.activities.reduce((dayTotal, activity) => dayTotal + (activity.cost || 0), 0),
    0
  );

  return (
    <Card className="group relative overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-xl">{trip.title}</CardTitle>
            <CardDescription className="flex items-center gap-1 mt-1">
              <MapPin className="h-3 w-3" />
              {trip.destination}
            </CardDescription>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-stone-400 opacity-0 transition-opacity group-hover:opacity-100"
            onClick={() => onDelete(trip.id)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="mb-4 flex items-center gap-4 text-sm text-stone-600">
          <div className="flex items-center gap-1">
            <Calendar className="h-4 w-4" />
            <span>
              {format(new Date(trip.startDate), "MMM d")} -{" "}
              {format(new Date(trip.endDate), "MMM d, yyyy")}
            </span>
          </div>
          <span className="text-stone-400">|</span>
          <span>{daysCount} days</span>
        </div>

        {trip.budget && (
          <div className="mb-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-stone-600">Budget</span>
              <span className={totalCost > trip.budget ? "text-red-600" : "text-green-600"}>
                {new Intl.NumberFormat("en-US", {
                  style: "currency",
                  currency: trip.currency,
                }).format(totalCost)}{" "}
                /{" "}
                {new Intl.NumberFormat("en-US", {
                  style: "currency",
                  currency: trip.currency,
                }).format(trip.budget)}
              </span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-stone-100">
              <div
                className={`h-full rounded-full transition-all ${
                  totalCost > trip.budget ? "bg-red-500" : "bg-green-500"
                }`}
                style={{
                  width: `${Math.min((totalCost / trip.budget) * 100, 100)}%`,
                }}
              />
            </div>
          </div>
        )}

        <Link href={`/trip/${trip.id}`}>
          <Button className="w-full">View Itinerary</Button>
        </Link>
      </CardContent>
    </Card>
  );
}
