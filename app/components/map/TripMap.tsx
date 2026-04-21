"use client";

import { useEffect, useMemo, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet";
import { useTripStore } from "@/app/lib/store";
import { Activity, ActivityTypeLabels } from "@/app/types";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { formatTime } from "@/app/lib/utils";

/* ─── Numbered marker icons ────────────────────────────── */

const MARKER_COLORS: Record<string, string> = {
  sightseeing: "#8B5CF6",
  food: "#F59E0B",
  transport: "#3B82F6",
  accommodation: "#10B981",
  shopping: "#EC4899",
  activity: "#22C55E",
  custom: "#78716C",
};

function createNumberedIcon(index: number, type: string): L.DivIcon {
  const color = MARKER_COLORS[type] || MARKER_COLORS.custom;
  return L.divIcon({
    className: "tinerari-marker",
    html: `
      <div style="
        width: 28px;
        height: 28px;
        border-radius: 50%;
        background: ${color};
        border: 2.5px solid white;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-size: 12px;
        font-weight: 700;
        font-family: 'DM Sans', system-ui, sans-serif;
      ">${index + 1}</div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -16],
  });
}

/* ─── Map bounds / center helper ────────────────────────── */

function MapController({
  activities,
  destinationLat,
  destinationLng,
}: {
  activities: Activity[];
  destinationLat?: number;
  destinationLng?: number;
}) {
  const map = useMap();

  useEffect(() => {
    const withPlace = activities.filter((a) => a.place);

    if (withPlace.length > 1) {
      // Fit bounds to show all pins
      const bounds = L.latLngBounds(
        withPlace.map((a) => [a.place!.lat, a.place!.lng])
      );
      map.fitBounds(bounds, { padding: [60, 60], maxZoom: 15 });
    } else if (withPlace.length === 1) {
      // Single pin → center on it
      map.setView(
        [withPlace[0].place!.lat, withPlace[0].place!.lng],
        14,
        { animate: true }
      );
    } else if (destinationLat && destinationLng) {
      // No pins → center on trip destination
      map.setView([destinationLat, destinationLng], 11, { animate: true });
    }
  }, [map, activities, destinationLat, destinationLng]);

  return null;
}

/* ─── Main TripMap component ─────────────────────────────── */

interface TripMapProps {
  tripId: string;
  dayId?: string;
}

export function TripMap({ tripId, dayId }: TripMapProps) {
  const trip = useTripStore((state) =>
    state.trips.find((t) => t.id === tripId)
  );
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Collect activities (for current day, or all if no dayId)
  const activities = useMemo(() => {
    if (!trip) return [];
    if (dayId) {
      const day = trip.days.find((d) => d.id === dayId);
      return day?.activities || [];
    }
    return trip.days.flatMap((d) => d.activities);
  }, [trip, dayId]);

  // Activities with places — sorted by order
  const placedActivities = useMemo(
    () =>
      [...activities]
        .filter((a) => a.place)
        .sort((a, b) => a.order - b.order),
    [activities]
  );

  // Route polyline coordinates
  const routeCoords: [number, number][] = useMemo(
    () =>
      placedActivities.map((a) => [a.place!.lat, a.place!.lng] as [number, number]),
    [placedActivities]
  );

  // Map center — use destination coords, or first activity, or world center
  const center: [number, number] = useMemo(() => {
    if (trip?.destinationLat && trip?.destinationLng) {
      return [trip.destinationLat, trip.destinationLng];
    }
    if (placedActivities.length > 0) {
      return [placedActivities[0].place!.lat, placedActivities[0].place!.lng];
    }
    return [41.3275, 19.8187]; // Tirana, Albania — better than Tokyo as default
  }, [trip, placedActivities]);

  if (!mounted) {
    return (
      <div className="flex h-full w-full items-center justify-center rounded-2xl bg-[hsl(38_25%_97%)]">
        <p className="text-sm text-[hsl(30_6%_62%)]">Loading map…</p>
      </div>
    );
  }

  if (!trip) return null;

  return (
    <div className="h-full w-full overflow-hidden rounded-2xl">
      <MapContainer
        center={center}
        zoom={trip?.destinationLat ? 11 : 4}
        scrollWheelZoom={true}
        className="h-full w-full"
      >
        {/* Warm-toned tiles that match the Tinerari aesthetic */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Smart centering/bounds */}
        <MapController
          activities={activities}
          destinationLat={trip.destinationLat}
          destinationLng={trip.destinationLng}
        />

        {/* Route polyline connecting activities in order */}
        {routeCoords.length >= 2 && (
          <Polyline
            positions={routeCoords}
            pathOptions={{
              color: "hsl(16, 75%, 54%)",
              weight: 2.5,
              opacity: 0.6,
              dashArray: "8 6",
              lineCap: "round",
            }}
          />
        )}

        {/* Numbered markers */}
        {placedActivities.map((activity, index) => (
          <Marker
            key={activity.id}
            position={[activity.place!.lat, activity.place!.lng]}
            icon={createNumberedIcon(index, activity.type)}
          >
            <Popup>
              <div className="min-w-[180px] p-1">
                <div className="flex items-center gap-2">
                  <div
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                    style={{
                      background:
                        MARKER_COLORS[activity.type] || MARKER_COLORS.custom,
                    }}
                  >
                    {index + 1}
                  </div>
                  <h4 className="text-sm font-semibold">{activity.title}</h4>
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  {activity.place!.name}
                </p>
                {activity.startTime && (
                  <p className="mt-0.5 text-xs text-gray-400">
                    {formatTime(activity.startTime)}
                  </p>
                )}
                <span
                  className="mt-1.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-medium text-white"
                  style={{
                    background:
                      MARKER_COLORS[activity.type] || MARKER_COLORS.custom,
                  }}
                >
                  {ActivityTypeLabels[activity.type] || activity.type}
                </span>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
