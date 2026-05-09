"use client";

import "mapbox-gl/dist/mapbox-gl.css";
import { useEffect, useMemo, useRef, useState } from "react";
import Map, {
  Marker,
  Popup,
  Source,
  Layer,
  type MapRef,
} from "react-map-gl/mapbox";
import { useTripStore } from "@/app/lib/store";
import { Activity, ActivityTypeLabels } from "@/app/types";
import {
  RouteSegment,
  getRouteSegments,
  haversineKm,
} from "@/app/lib/routing";
import { getActivityStyle } from "@/app/lib/activity-style";
import { formatTime } from "@/app/lib/utils";
import { MapPinned } from "lucide-react";

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
const MAP_STYLE = "mapbox://styles/mapbox/dark-v11";

/* ─── Bounds helper ──────────────────────────────────────── */

function computeBounds(
  points: { lat: number; lng: number }[]
): [[number, number], [number, number]] | null {
  if (points.length === 0) return null;
  let minLat = Infinity, maxLat = -Infinity, minLng = Infinity, maxLng = -Infinity;
  for (const p of points) {
    if (p.lat < minLat) minLat = p.lat;
    if (p.lat > maxLat) maxLat = p.lat;
    if (p.lng < minLng) minLng = p.lng;
    if (p.lng > maxLng) maxLng = p.lng;
  }
  return [[minLng, minLat], [maxLng, maxLat]];
}

/* ─── Cluster helper for smart resting zoom ──────────────── */

const CLUSTER_THRESHOLD_KM = 50;

/**
 * Single-link agglomerative clustering by haversine distance.
 *
 * Used to pick a "resting zoom" that focuses on the dominant geographic
 * cluster instead of getting dragged to a continent-wide view by outliers.
 * Example: a Tirana day with [LHR, TIA, Durres] returns just [TIA, Durres]
 * — LHR is far from the other two, so it forms its own one-element cluster
 * that we ignore.
 *
 * Tie-broken by smaller geographic spread (most useful for tight planning).
 */
function dominantCluster(activities: Activity[]): Activity[] {
  const placed = activities.filter((a) => a.place);
  if (placed.length <= 2) return placed;

  // Each activity starts as its own cluster.
  let clusters: Activity[][] = placed.map((a) => [a]);

  // Merge until no more pairs are within threshold.
  let merged = true;
  while (merged) {
    merged = false;
    outer: for (let i = 0; i < clusters.length; i++) {
      for (let j = i + 1; j < clusters.length; j++) {
        const close = clusters[i].some((a) =>
          clusters[j].some(
            (b) =>
              haversineKm(a.place!.lat, a.place!.lng, b.place!.lat, b.place!.lng) <=
              CLUSTER_THRESHOLD_KM
          )
        );
        if (close) {
          clusters[i] = [...clusters[i], ...clusters[j]];
          clusters.splice(j, 1);
          merged = true;
          break outer;
        }
      }
    }
  }

  // Pick the largest cluster; tie-break by smaller spread.
  function spread(cluster: Activity[]): number {
    let max = 0;
    for (let i = 0; i < cluster.length; i++) {
      for (let j = i + 1; j < cluster.length; j++) {
        const d = haversineKm(
          cluster[i].place!.lat,
          cluster[i].place!.lng,
          cluster[j].place!.lat,
          cluster[j].place!.lng
        );
        if (d > max) max = d;
      }
    }
    return max;
  }

  return clusters.reduce((best, c) => {
    if (c.length > best.length) return c;
    if (c.length === best.length && spread(c) < spread(best)) return c;
    return best;
  }, clusters[0]);
}

/* ─── Empty state when no Mapbox token is configured ────── */

function NoTokenPlaceholder() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 rounded-2xl bg-[hsl(var(--bg-secondary))] p-6 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[hsl(var(--accent-soft))]">
        <MapPinned className="h-6 w-6 text-[hsl(var(--accent))]" />
      </div>
      <p className="font-display text-lg">Map needs a Mapbox token</p>
      <p className="max-w-xs text-sm text-[hsl(var(--text-secondary))]">
        Set <code className="rounded bg-[hsl(var(--border-subtle))] px-1.5 py-0.5 font-mono text-xs">NEXT_PUBLIC_MAPBOX_TOKEN</code> in
        <code className="ml-1 rounded bg-[hsl(var(--border-subtle))] px-1.5 py-0.5 font-mono text-xs">.env.local</code> to enable
        the map. Free tier covers 50,000 loads/month.
      </p>
    </div>
  );
}

/* ─── Main TripMap ───────────────────────────────────────── */

interface TripMapProps {
  tripId: string;
}

export function TripMap({ tripId }: TripMapProps) {
  const trip = useTripStore((s) => s.trips.find((t) => t.id === tripId));
  const currentDayId = useTripStore((s) => s.currentDayId);
  const focusedActivityId = useTripStore((s) => s.focusedActivityId);
  const setFocusedActivity = useTripStore((s) => s.setFocusedActivity);
  const mapRef = useRef<MapRef>(null);
  const [routeSegments, setRouteSegments] = useState<RouteSegment[]>([]);
  const [popupActivity, setPopupActivity] = useState<{
    activity: Activity;
    index: number;
  } | null>(null);

  // Switching days resets focus — the user has moved on from the focused stop.
  useEffect(() => {
    setFocusedActivity(null);
  }, [currentDayId, setFocusedActivity]);

  // ESC clears focus globally.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setFocusedActivity(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setFocusedActivity]);

  // Activities-with-place grouped by day, ordered.
  const placedByDay = useMemo(() => {
    if (!trip) return [] as { dayId: string; activities: Activity[] }[];
    return trip.days.map((d) => ({
      dayId: d.id,
      activities: d.activities
        .filter((a) => a.place)
        .sort((a, b) => a.order - b.order),
    }));
  }, [trip]);

  // All placed activities flat (for marker lookup, focused-activity flyTo).
  const placedActivities = useMemo(
    () => placedByDay.flatMap((g) => g.activities),
    [placedByDay]
  );

  // Resting zoom = dominant geographic cluster across the WHOLE trip. We
  // intentionally don't follow the active day here — scrolling through days
  // shouldn't zoom the map; the user opted out of that whiplash. Day-level
  // focus is reserved for explicit interactions (clicking an activity card
  // flies to that stop). Outliers are dropped via clustering so a stray
  // departure-airport on a different continent doesn't drag us to world view.
  const focusActivities = useMemo(
    () => dominantCluster(placedActivities),
    [placedActivities]
  );

  // Stable key over per-day waypoints — re-fetch routes when coords OR
  // user-chosen transit modes change.
  const routeKey = useMemo(
    () =>
      placedByDay
        .map((g) =>
          g.activities
            .map(
              (a) =>
                `${a.place!.lat},${a.place!.lng}:${a.transitMode ?? "auto"}`
            )
            .join("|")
        )
        .join("//"),
    [placedByDay]
  );

  // Fetch routes per day group, honoring per-segment mode overrides.
  useEffect(() => {
    const groups = placedByDay
      .map((g) =>
        g.activities.map((a) => ({
          lat: a.place!.lat,
          lng: a.place!.lng,
          outgoingMode: a.transitMode,
        }))
      )
      .filter((wps) => wps.length >= 2);

    if (groups.length === 0) {
      setRouteSegments([]);
      return;
    }

    let cancelled = false;
    Promise.all(groups.map((wps) => getRouteSegments(wps)))
      .then((perDay) => {
        if (!cancelled) setRouteSegments(perDay.flat());
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeKey]);

  // Pan/zoom to fit when current day changes.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || focusActivities.length === 0) return;
    if (focusActivities.length === 1) {
      const a = focusActivities[0];
      map.flyTo({
        center: [a.place!.lng, a.place!.lat],
        zoom: 14,
        duration: 700,
      });
    } else {
      const points = focusActivities.map((a) => ({
        lat: a.place!.lat,
        lng: a.place!.lng,
      }));
      const b = computeBounds(points);
      if (b) {
        map.fitBounds(b, {
          padding: { top: 80, bottom: 80, left: 80, right: 80 },
          maxZoom: 15,
          duration: 700,
        });
      }
    }
  }, [focusActivities]);

  // Zoom in tight when the user clicks a single activity card.
  // Runs AFTER the day-fit effect, so clicking always wins.
  useEffect(() => {
    if (!focusedActivityId) return;
    const map = mapRef.current;
    if (!map) return;
    const target = placedActivities.find((a) => a.id === focusedActivityId);
    if (!target) return;
    map.flyTo({
      center: [target.place!.lng, target.place!.lat],
      zoom: 16,
      duration: 600,
      essential: true,
    });
  }, [focusedActivityId, placedActivities]);

  // GeoJSON for route polylines (one feature per segment).
  // Mapbox coords are [lng, lat] — our routing uses [lat, lng].
  const routeFeatures = useMemo(
    () => ({
      type: "FeatureCollection" as const,
      features: routeSegments.map((seg) => ({
        type: "Feature" as const,
        properties: { mode: seg.mode },
        geometry: {
          type: "LineString" as const,
          coordinates: seg.coords.map(([lat, lng]) => [lng, lat]),
        },
      })),
    }),
    [routeSegments]
  );

  if (!MAPBOX_TOKEN) return <NoTokenPlaceholder />;
  if (!trip) return null;

  const initialLng = trip.destinationLng ?? 0;
  const initialLat = trip.destinationLat ?? 20;
  const initialZoom = trip.destinationLat ? 11 : 2;

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl">
      <Map
        ref={mapRef}
        mapboxAccessToken={MAPBOX_TOKEN}
        mapStyle={MAP_STYLE}
        initialViewState={{
          longitude: initialLng,
          latitude: initialLat,
          zoom: initialZoom,
        }}
        style={{ width: "100%", height: "100%" }}
        onClick={() => {
          setPopupActivity(null);
          setFocusedActivity(null);
        }}
      >
        {/* Route polylines — one layer per transit mode so each gets its own
            dash + width (Mapbox doesn't support data-driven dasharray). */}
        <Source id="routes" type="geojson" data={routeFeatures}>
          <Layer
            id="route-walking"
            type="line"
            filter={["==", ["get", "mode"], "walking"]}
            paint={{
              "line-color": "#10B981",
              "line-width": 3.5,
              "line-opacity": 0.9,
              "line-dasharray": [0.4, 1.2],
            }}
            layout={{ "line-cap": "round", "line-join": "round" }}
          />
          <Layer
            id="route-cycling"
            type="line"
            filter={["==", ["get", "mode"], "cycling"]}
            paint={{
              "line-color": "#3B82F6",
              "line-width": 3.5,
              "line-opacity": 0.9,
              "line-dasharray": [1, 0.6],
            }}
            layout={{ "line-cap": "round", "line-join": "round" }}
          />
          <Layer
            id="route-driving"
            type="line"
            filter={["==", ["get", "mode"], "driving"]}
            paint={{
              "line-color": "hsl(16, 75%, 58%)",
              "line-width": 4,
              "line-opacity": 0.85,
            }}
            layout={{ "line-cap": "round", "line-join": "round" }}
          />
          <Layer
            id="route-flight"
            type="line"
            filter={["==", ["get", "mode"], "flight"]}
            paint={{
              "line-color": "#8B5CF6",
              "line-width": 2.5,
              "line-opacity": 0.75,
              "line-dasharray": [1.5, 1],
            }}
            layout={{ "line-cap": "round", "line-join": "round" }}
          />
        </Source>

        {/* Numbered markers — per-day numbering, faded when not the current day. */}
        {placedByDay.flatMap((group) =>
          group.activities.map((activity, index) => {
            const faded = !!currentDayId && group.dayId !== currentDayId;
            const style = getActivityStyle(activity.type);
            return (
              <Marker
                key={activity.id}
                longitude={activity.place!.lng}
                latitude={activity.place!.lat}
                anchor="center"
                onClick={(e) => {
                  e.originalEvent.stopPropagation();
                  setPopupActivity({ activity, index });
                }}
              >
                <div
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: "50%",
                    background: style.hex,
                    border: "2.5px solid white",
                    boxShadow: `0 2px 8px rgba(0,0,0,${faded ? 0.15 : 0.3})`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "white",
                    fontSize: 12,
                    fontWeight: 700,
                    fontFamily: "'DM Sans', system-ui, sans-serif",
                    opacity: faded ? 0.45 : 1,
                    transition: "opacity 0.25s ease",
                    cursor: "pointer",
                  }}
                >
                  {index + 1}
                </div>
              </Marker>
            );
          })
        )}

        {/* Popup */}
        {popupActivity && (
          <Popup
            longitude={popupActivity.activity.place!.lng}
            latitude={popupActivity.activity.place!.lat}
            anchor="bottom"
            offset={20}
            closeButton={false}
            closeOnClick={false}
            onClose={() => setPopupActivity(null)}
            className="tripflow-popup"
          >
            <div className="min-w-[180px] p-1">
              <div className="flex items-center gap-2">
                <div
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                  style={{
                    background: getActivityStyle(popupActivity.activity.type).hex,
                  }}
                >
                  {popupActivity.index + 1}
                </div>
                <h4 className="text-sm font-semibold">
                  {popupActivity.activity.title}
                </h4>
              </div>
              <p className="mt-1 text-xs text-gray-500">
                {popupActivity.activity.place!.name}
              </p>
              {popupActivity.activity.startTime && (
                <p className="mt-0.5 text-xs text-gray-400">
                  {formatTime(popupActivity.activity.startTime)}
                </p>
              )}
              <span
                className="mt-1.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-medium text-white"
                style={{
                  background: getActivityStyle(popupActivity.activity.type).hex,
                }}
              >
                {ActivityTypeLabels[popupActivity.activity.type] ||
                  popupActivity.activity.type}
              </span>
            </div>
          </Popup>
        )}
      </Map>
    </div>
  );
}
