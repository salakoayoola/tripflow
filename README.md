# Tinerari — What's on your *iti*nerari?

A modern, dark-themed trip planner with day-by-day itineraries, an interactive
Mapbox GL globe, real per-mode travel times, and offline-first local storage.

## Features

### Trip management
- Create / delete trips. Slim creation flow: trip name + start date.
- Auto-generated days (4 by default) with `+ Add day` and per-tab `×` to
  remove. Trip start/end auto-recompute as days are added or removed.
- Single continuous scroll itinerary across all days; sticky day tabs with
  scroll-spy to highlight the day in view.

### Activities
- Drag-and-drop reordering within a day (@dnd-kit, with keyboard support).
- Inline place search per day. Adds an activity from a Mapbox result with
  one click (or Enter); falls back to a freeform "as custom activity" entry.
- 7 activity types: Sightseeing / Food / Transport / Accommodation /
  Shopping / Activity / Custom — each with its own emoji + accent color.
- **Type picker** on every card. Click the type pill, pick another type,
  the colored accent bar + map marker color update instantly.
- Time UX: start time + natural-language duration (`90`, `1h30`, `1.5h`).
  Card shows `10:00 AM → 11:30 AM · 1h 30m`. Day header shows `DAY TOTAL · 4h 30m`.
  Overlap warnings when a stop starts before the previous one ends.
- Activity costs in any currency; trip-level budget tracking.
- Activity card photo thumbnails via Unsplash (when configured).

### Map
- Mapbox GL `dark-v11` style, smooth vector tiles.
- **Smart resting zoom** — clusters activities by haversine distance
  (50 km threshold) and fits to the dominant cluster. Outliers (e.g. a
  departure airport on a different continent) don't drag the view to a
  world map.
- Per-day numbered markers in the activity's accent color; markers from
  other days fade to 45% so the current day stays visually dominant.
- Per-day route polylines drawn as actual road geometry. **Per-mode
  routing**: click a travel chip to switch Walk / Bike / Drive / Flight;
  duration + distance update from Mapbox Directions.
- Click an activity card → map flies to that stop. Click the map / press
  ESC → return to the resting cluster view.

### Places & Search
- Mapbox Search Box for POIs, addresses, places, and **postcodes**
  (UK postcodes like `SW1A 1AA`, US ZIPs like `10001`). Proximity-biased
  to the trip's anchor.
- Bundled airport JSON for IATA / ICAO code matches (`TIA`, `JFK`, …).
  Works fully offline of any geocoder.
- Nominatim fallback when no Mapbox token is configured.
- Auto-anchoring: the first placed activity sets the trip's destination
  coordinates; subsequent searches get proximity bias from there.

### Hero
- Mapbox GL globe background with auto-rotation, lazy-loaded so first
  paint stays fast.
- Static gradient fallback when no Mapbox token is set.

### Data
- LocalStorage persistence via Zustand (`tinerari-storage`). Trips stay on
  the device; nothing leaves the browser by default.
- Server API routes proxy Mapbox / OSRM / Unsplash with TTL caches,
  in-flight dedup, and a sliding-window rate limit on Unsplash. Soft-fail
  on upstream errors — empty results, never a 5xx leaking to the UI.
- Route fallbacks (locally-computed straight lines) are never cached, so a
  brief network outage doesn't strand stale lines on the map.

### Demo-mode password gate (optional)
- Set `DEMO_PASSWORD` and the `/trips`, `/trip/*`, and upstream API routes
  require visitors to enter the password at `/unlock`. Cookie lasts 24h.
- Hero (`/`) stays public so the marketing surface is browseable.
- Leave `DEMO_PASSWORD` unset and the gate is disabled — every route is
  fully public.

## Tech Stack

- **Framework**: Next.js 14 (App Router) + Edge middleware for the gate.
- **Language**: TypeScript.
- **Styling**: Tailwind CSS, semantic CSS variables.
- **Map**: Mapbox GL JS via `react-map-gl/mapbox`.
- **State**: Zustand with `persist` (localStorage).
- **DnD**: `@dnd-kit/core` + `@dnd-kit/sortable`.
- **Server providers**: Mapbox Search Box / Directions, OSRM (fallback),
  Nominatim (fallback), Unsplash.
- **Date handling**: `date-fns`. **Icons**: `lucide-react`.

## Quick start

```bash
git clone https://github.com/salakoayoola/tripflow.git
cd tripflow
npm install
cp .env.example .env.local   # add tokens you want, all optional
npm run dev
```

Open <http://localhost:3000>.

## Configuration

Every variable is optional. The app gracefully degrades when one is unset.

| Variable | Effect |
|----------|--------|
| `NEXT_PUBLIC_MAPBOX_TOKEN` | Recommended. Powers the map tiles (dark-v11), the home-page globe, geocoding via Search Box, and per-mode routing via Directions. Free tier: 100k geocoding + 100k directions + 50k tile loads / month. Get a token at https://account.mapbox.com. |
| `UNSPLASH_ACCESS_KEY` | Server-side only (preferred). Activity-card photo thumbnails via Unsplash search. Free tier: 50 req/hour. Get a key at https://unsplash.com/developers. |
| `NEXT_PUBLIC_UNSPLASH_ACCESS_KEY` | Client-exposed fallback if server-only key isn't set. |
| `DEMO_PASSWORD` | When set, gates `/trips`, `/trip/*`, and upstream API routes behind a password prompt at `/unlock`. Leave empty for an open deployment. |

Without any keys: search falls back to Nominatim, photos don't render, the
globe is replaced by a static gradient, and the gate stays open.

## Deployment

The app is a stock Next.js 14 project — any Next-compatible host works.
Recommended path is **Vercel** (free tier handles everything including the
edge middleware).

1. Push to a GitHub repo (this one is at `salakoayoola/tripflow`).
2. Import the repo at <https://vercel.com/new>; accept the defaults.
3. In **Project Settings → Environment Variables**, add:
   - `NEXT_PUBLIC_MAPBOX_TOKEN` (recommended)
   - `UNSPLASH_ACCESS_KEY` (optional, for photos)
   - `DEMO_PASSWORD` (optional, set to gate the trips area)
4. Redeploy. The middleware reads `DEMO_PASSWORD` at runtime, so toggling
   it on/off only requires changing the env var and redeploying.

The app also ships a Dockerfile and `nixpacks.toml` for Coolify / fly.io /
Railway / etc.

## Project structure

```
app/
├── api/                      Server routes (places, routing, photos, unlock)
├── components/
│   ├── itinerary/            DayTabs, ItineraryTimeline, TravelChip
│   ├── map/                  TripMap (Mapbox GL)
│   ├── trip/                 TripHero, TripsList, TripCreateDialog, HeroGlobe
│   └── ui/                   Reusable primitives
├── hooks/                    useDebounce, usePlacePhoto
├── lib/
│   ├── activity-style.ts     Type → color/icon/hex
│   ├── airports.{ts,json}    IATA / ICAO bundled dataset
│   ├── mapbox.ts             Client-side Mapbox helpers
│   ├── nominatim.ts          Client wrappers for /api/places/*
│   ├── routing.ts            Client wrapper for /api/routing/segment
│   ├── time.ts               parseDuration, getEndTime, getOverlapMinutes
│   ├── unsplash.ts           Client wrapper for /api/photos/unsplash
│   ├── server/               Provider integrations (server-only)
│   └── store.ts              Zustand store
├── trip/[id]/                Trip detail page
├── trips/                    Trips dashboard
├── unlock/                   Demo-password unlock page
├── page.tsx                  / hero
└── layout.tsx                Root layout
middleware.ts                 Edge middleware for the demo gate
```

## Roadmap

### Shipped ✅
- Trip CRUD, day add/remove, activity CRUD with drag-and-drop reordering
- Mapbox GL dark map + globe hero
- Mapbox Search Box geocoding (places, addresses, postcodes)
  with airport-code lookup and Nominatim fallback
- Mapbox Directions per-mode routing with user override
- Smart cluster resting zoom + click-to-fly + ESC-to-reset
- Time UX (start→end ranges, NL duration, overlap warnings, day totals)
- Unsplash photo thumbnails with TTL cache + sliding-window rate limit
- Soft-fail server proxies, fallback non-caching
- Activity type editing via in-card picker
- Demo-password gate (optional, edge middleware)

### Tracked next ([GitHub issues](https://github.com/salakoayoola/tripflow/issues))
- JSON import / export (offline-first promise — currently localStorage only)
- Trip metadata edit (rename, reschedule, change budget after creation)
- Optional cloud sync (Supabase Auth + Postgres + RLS)
- Read-only share links
- Print / PDF export
- Tests (Vitest + React Testing Library; zero coverage today)
- AI itinerary draft generation

## Contributing

Personal project, but PRs and issues welcome. Run `npm run build` and
`npx tsc --noEmit` before opening one.

## License

MIT.

## Credits

- Maps & directions: Mapbox + © OpenStreetMap contributors.
- Photos: Unsplash. Icons: Lucide.
