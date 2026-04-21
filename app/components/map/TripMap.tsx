"use client";

import { useEffect, useMemo, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import { useTripStore } from "@/app/lib/store";
import { Activity, ActivityTypeColors } from "@/app/types";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { formatTime } from "@/app/lib/utils";

// Fix Leaflet marker icons
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

const DefaultIcon = L.icon({
  iconUrl: markerIcon.src,
  shadowUrl: markerShadow.src,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

L.Marker.prototype.options.icon = DefaultIcon;

interface TripMapProps {
  tripId: string;
  dayId?: string;
}

function MapBounds({ activities }: { activities: Activity[] }) {
  const map = useMap();

  useEffect(() => {
    const activitiesWithPlace = activities.filter((a) => a.place);
    if (activitiesWithPlace.length === 0) return;

    const bounds = L.latLngBounds(
      activitiesWithPlace.map((a) => [a.place!.lat, a.place!.lng])
    );
    map.fitBounds(bounds, { padding: [50, 50] });
  }, [map, activities]);

  return null;
}

export function TripMap({ tripId, dayId }: TripMapProps) {
  const trip = useTripStore((state) => state.trips.find((t) => t.id === tripId));
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const activities = useMemo(() => {
    if (!trip) return [];
    if (dayId) {
      const day = trip.days.find((d) => d.id === dayId);
      return day?.activities.filter((a) => a.place) || [];
    }
    return trip.days.flatMap((d) => d.activities).filter((a) => a.place);
  }, [trip, dayId]);

  const defaultCenter: [number, number] = [35.6762, 139.6503]; // Tokyo

  const getMarkerColor = (type: string) => {
    return ActivityTypeColors[type as keyof typeof ActivityTypeColors] || "bg-blue-500";
  };

  if (!mounted) {
    return (
      <div className="h-full w-full rounded-lg bg-stone-100 flex items-center justify-center">
        <p className="text-stone-400">Loading map...</p>
      </div>
    );
  }

  if (!trip) return null;

  return (
    <div className="h-full w-full rounded-lg overflow-hidden">
      <MapContainer
        center={defaultCenter}
        zoom={13}
        scrollWheelZoom={true}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapBounds activities={activities} />
        {activities.map((activity) =>
          activity.place ? (
            <Marker
              key={activity.id}
              position={[activity.place.lat, activity.place.lng]}
            >
              <Popup>
                <div className="p-2 min-w-[200px]">
                  <h4 className="font-semibold">{activity.title}</h4>
                  <p className="text-sm text-stone-600">{activity.place.name}</p>
                  {activity.startTime && (
                    <p className="text-sm text-stone-500">
                      {formatTime(activity.startTime)}
                    </p>
                  )}
                  <div
                    className={`mt-2 inline-block rounded-full px-2 py-0.5 text-xs text-white ${getMarkerColor(
                      activity.type
                    )}`}
                  >
                    {activity.type}
                  </div>
                </div>
              </Popup>
            </Marker>
          ) : null
        )}
      </MapContainer>
    </div>
  );
}
