"use client";

import { useTripStore } from "@/app/lib/store";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/app/components/ui/dialog";
import { ArrowRight, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { format, addDays } from "date-fns";
import { useRouter } from "next/navigation";

/**
 * Minimal trip creation: name + start date. Destination intentionally
 * removed — the trip auto-anchors to the first placed activity, so place
 * search still gets proximity bias once you're inside the trip.
 */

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
  const [startDate, setStartDate] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!open) {
      setTripName("");
      setStartDate("");
      setCreating(false);
    }
  }, [open]);

  useEffect(() => {
    if (!startDate) {
      setStartDate(format(addDays(new Date(), 1), "yyyy-MM-dd"));
    }
  }, [startDate]);

  const handleCreate = () => {
    const name = tripName.trim();
    if (!name || !startDate) return;

    setCreating(true);
    const tripId = createTrip({
      title: name,
      destination: "",
      startDate,
      currency: "USD",
    });

    if (tripId) {
      router.push(`/trip/${tripId}`);
    }

    onOpenChange(false);
  };

  const isValid = tripName.trim().length > 0 && !!startDate;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden rounded-2xl border-0 p-0 shadow-2xl sm:max-w-md">
        <div className="relative overflow-hidden bg-gradient-to-br from-[hsl(var(--accent))] to-[hsl(30_70%_50%)] px-6 pb-5 pt-6 noise">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-white">
              New trip
            </DialogTitle>
          </DialogHeader>
        </div>

        <div className="space-y-5 p-6">
          <div className="space-y-1.5">
            <label className="text-xs font-medium uppercase tracking-wider text-[hsl(var(--text-secondary))]">
              Trip name
            </label>
            <input
              type="text"
              autoFocus
              value={tripName}
              onChange={(e) => setTripName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && isValid) handleCreate();
              }}
              placeholder="e.g., Tokyo for cherry blossom"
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
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[hsl(var(--accent))] px-5 py-3 text-sm font-semibold text-[hsl(var(--accent-foreground))] shadow-sm transition-all hover:bg-[hsl(var(--accent-hover))] hover:shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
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
