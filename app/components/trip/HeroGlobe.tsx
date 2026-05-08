"use client";

import "mapbox-gl/dist/mapbox-gl.css";
import { useEffect, useRef } from "react";
import Map, { Marker, type MapRef } from "react-map-gl/mapbox";

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

// A handful of evocative cities. Pure visual — drives the city pins on the
// globe, not tied to any user data.
const SHOWCASE_CITIES: { name: string; lat: number; lng: number }[] = [
  { name: "Tokyo", lat: 35.6762, lng: 139.6503 },
  { name: "Paris", lat: 48.8566, lng: 2.3522 },
  { name: "New York", lat: 40.7128, lng: -74.006 },
  { name: "Cape Town", lat: -33.9249, lng: 18.4241 },
  { name: "Rio", lat: -22.9068, lng: -43.1729 },
  { name: "Sydney", lat: -33.8688, lng: 151.2093 },
  { name: "Reykjavík", lat: 64.1466, lng: -21.9426 },
  { name: "Marrakech", lat: 31.6295, lng: -7.9811 },
  { name: "Tirana", lat: 41.3275, lng: 19.8187 },
];

const SPIN_DEG_PER_SEC = 4;

export function HeroGlobe() {
  const mapRef = useRef<MapRef>(null);

  // Auto-rotate the globe. Stops as soon as the user interacts (touch / drag /
  // wheel), since we want a passive backdrop, not a fight for attention.
  useEffect(() => {
    let raf: number | null = null;
    let last = performance.now();
    let stopped = false;

    function spin(now: number) {
      const map = mapRef.current?.getMap();
      if (!map || stopped) return;
      const dt = (now - last) / 1000;
      last = now;
      const center = map.getCenter();
      center.lng -= SPIN_DEG_PER_SEC * dt;
      map.setCenter(center);
      raf = requestAnimationFrame(spin);
    }

    function stop() {
      stopped = true;
      if (raf !== null) cancelAnimationFrame(raf);
    }

    raf = requestAnimationFrame(spin);

    const el = mapRef.current?.getMap()?.getCanvas();
    el?.addEventListener("pointerdown", stop, { once: true });
    el?.addEventListener("wheel", stop, { once: true });

    return () => {
      stop();
      el?.removeEventListener("pointerdown", stop);
      el?.removeEventListener("wheel", stop);
    };
  }, []);

  if (!MAPBOX_TOKEN) {
    // Silent fallback: the parent shows a static gradient instead of the globe.
    return null;
  }

  return (
    <Map
      ref={mapRef}
      mapboxAccessToken={MAPBOX_TOKEN}
      mapStyle="mapbox://styles/mapbox/dark-v11"
      projection={{ name: "globe" }}
      initialViewState={{ longitude: 19.8, latitude: 30, zoom: 1.6 }}
      interactive={true}
      attributionControl={false}
      style={{ width: "100%", height: "100%" }}
      // Mapbox v3 globe atmosphere defaults look great; we don't override.
    >
      {SHOWCASE_CITIES.map((c) => (
        <Marker key={c.name} longitude={c.lng} latitude={c.lat} anchor="center">
          <div
            style={{
              width: 10,
              height: 10,
              borderRadius: "50%",
              background: "hsl(16 75% 58%)",
              boxShadow: "0 0 12px hsl(16 75% 58% / 0.7), 0 0 4px hsl(16 75% 58%)",
            }}
            aria-hidden
          />
        </Marker>
      ))}
    </Map>
  );
}
