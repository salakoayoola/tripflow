# Tinerari - Product Requirements Document

## 1. Executive Summary

### 1.1 Product Vision
Tinerari is a modern, intuitive trip planning application that helps travelers organize their adventures with day-by-day itineraries, interactive maps, and budget tracking. Built with a focus on simplicity and offline-first functionality, Tinerari enables users to plan trips collaboratively while maintaining full control of their data.

### 1.2 Brand
- **Name**: Tinerari (from "itinerary" — clipped, musical, memorable)
- **Tagline**: "Every day, plotted."
- **Personality**: Warm, precise, worldly — like a well-traveled friend

### 1.3 Target Audience
- **Primary**: Solo travelers and couples aged 25-45 who plan 2-14 day trips
- **Secondary**: Friend groups planning group travel
- **Tertiary**: Travel bloggers and content creators documenting journeys

### 1.4 Success Metrics
- User can create a complete 7-day trip itinerary in under 10 minutes
- 90%+ of users return to edit their trips within 48 hours
- Zero data loss with offline-first architecture

---

## 2. Problem Statement

### 2.1 Current Pain Points
1. **Spreadsheet Hell**: Travelers resort to Google Sheets/Excel for itinerary planning—rigid, ugly, and hard to share
2. **Fragmented Tools**: Using separate apps for maps, notes, budgeting, and bookings
3. **Connectivity Anxiety**: Most travel apps fail without internet—exactly when you need them most
4. **Collaboration Friction**: Sharing trip plans requires exporting/importing or screenshots
5. **Privacy Concerns**: Commercial apps monetize travel data and preferences

### 2.2 Solution Overview
Tinerari provides a unified, privacy-focused trip planning experience with:
- Visual day-by-day itinerary builder
- Integrated map visualization
- Offline-first data storage
- Simple sharing via exportable formats
- Self-hostable for privacy-conscious users

---

## 3. Feature Specifications

### 3.1 Core Features

#### 3.1.1 Trip Management
| Feature | Description | Priority | Status |
|---------|-------------|----------|--------|
| Create Trip | Slim creation: trip name + start date only | P0 | ✅ |
| Delete Trip | Remove trip from dashboard (no confirmation yet) | P0 | ✅ |
| Trip List View | Dashboard showing all trips with cover images | P0 | ✅ |
| Edit Trip Metadata | Rename, reschedule, change budget after creation | P0 | 🔲 (tracked) |
| Add / Remove Days | UI on day tabs, recomputes trip start/end | P0 | ✅ |
| Auto-anchor | First placed activity sets destination coords | P1 | ✅ |
| Trip Duplication | Clone existing trip as template | P2 | 🔲 |
| Trip Templates | Pre-built itineraries for popular destinations | P2 | 🔲 |

**Trip Metadata Fields:**
- Title (required, free-form)
- Destination (auto-derived from first placed activity; optional)
- Destination coordinates (auto-set when first place is added)
- Start Date (required at creation; recomputed when days are removed)
- End Date (auto-derived from days array)
- Cover Image (optional, currently picked from a small bundled set by hash of destination/title)
- Budget Limit (optional, number with currency)
- Currency (default: USD)

#### 3.1.2 Day-by-Day Itinerary
| Feature | Description | Priority | Status |
|---------|-------------|----------|--------|
| Auto-generate Days | Create days based on trip duration | P0 | ✅ |
| Day Navigation | Sticky day tabs with scroll-spy on continuous scroll | P0 | ✅ |
| Add Day | `+ Add day` tile after the last day tab | P0 | ✅ |
| Remove Day | Hover `×` on day tab; confirms when day has activities | P0 | ✅ |
| Add Activity | Inline place search per day | P0 | ✅ |
| Edit Activity | Inline edit panel (Starts / Duration / Cost / Notes) | P0 | ✅ |
| Delete Activity | Remove from card actions (no undo) | P0 | ✅ |
| Drag-and-Drop Reordering | Reorder activities within day (@dnd-kit, keyboard ok) | P1 | ✅ |
| Time Scheduling | Start time + natural-language duration | P1 | ✅ |
| Time Range Display | `10:00 AM → 11:30 AM · 1h 30m` on every card | P1 | ✅ |
| Day Total Duration | `🕐 4h 30m` mono chip in day header | P1 | ✅ |
| Overlap Warning | Red chip when activity starts before previous ends | P1 | ✅ |
| Activity Types | 7 types selectable; in-card type picker | P0 | ✅ |
| Travel Chips | Walk/Bike/Drive/Flight inferred between consecutive placed stops | P1 | ✅ |
| Travel Mode Override | Click chip → pick mode → time + line update | P1 | ✅ |
| Day Notes | Free-text notes for each day | P2 | 🔲 |

**Activity Types** (current set, 7):
- 🏛️ Sightseeing (museums, landmarks, tours)
- 🍽️ Food & Drink (restaurants, cafes, bars)
- 🚗 Transport (flights, trains, car rental)
- 🏨 Accommodation (hotels, Airbnb)
- 🛍️ Shopping (markets, stores)
- 🎯 Activity (parks, hikes, beaches, sports)
- 📝 Custom (anything else, including raw addresses / postcodes)

`Entertainment` and `Outdoor` from the original spec were merged into
`Activity` to keep the picker scannable.

**Activity Fields:**
- Title (required)
- Type (required, in-card picker, 7 options)
- Place / Location (optional; carries lat/lng for the map)
- Start Time (optional, time picker)
- Duration (optional, free-text NL parser: `90`, `1h30`, `1.5h`, `2h 5`, …)
- Notes (optional)
- Cost (optional, amount + currency)
- Transit Mode to next stop (optional — Walk / Bike / Drive / Flight / Auto)
- Booking Reference (planned, not implemented)

#### 3.1.3 Places & Search
| Feature | Description | Priority | Status |
|---------|-------------|----------|--------|
| Place Search | Mapbox Search Box (POI / address / place / postcode) when token set; Nominatim fallback | P0 | ✅ |
| Postcode Support | UK postcodes (`SW1A 1AA`) and US ZIPs (`10001`) resolve to coords | P1 | ✅ |
| Airport Code Lookup | Bundled `airports.json` matches IATA / ICAO codes (`TIA`, `JFK`, …) offline | P1 | ✅ |
| Proximity Bias | Search biased to trip's destination coords (auto-anchored after first place) | P1 | ✅ |
| Custom Places | "Add as custom activity" freeform entry from search bar | P1 | ✅ |
| Place Photos | Unsplash thumbnails per placed activity (when key configured) | P2 | ✅ |
| Place Details | View place information | P0 | ✅ |
| Save Places | Store places in trip | P0 | ✅ |
| Opening Hours | Show business hours | P2 | 🔲 |

**Place Data Model:**
```typescript
interface Place {
  id: string;                    // Unique identifier
  name: string;                  // Display name
  address: string;               // Full address
  lat: number;                   // Latitude
  lng: number;                   // Longitude
  osmId?: string;               // OpenStreetMap ID
  type?: string;                // POI type
  phone?: string;               // Contact number
  website?: string;             // Website URL
  rating?: number;              // Rating 0-5
  photos?: string[];            // Photo URLs
  notes?: string;               // User notes
  savedAt: Date;               // When saved
}
```

#### 3.1.4 Map Integration
| Feature | Description | Priority | Status |
|---------|-------------|----------|--------|
| Interactive Map | Mapbox GL `dark-v11` via `react-map-gl/mapbox` | P0 | ✅ |
| Hero Globe | Mapbox GL globe projection on `/`, auto-spinning, lazy-loaded | P1 | ✅ |
| Activity Markers | Per-day numbered, accent-colored, faded for non-current day | P0 | ✅ |
| Smart Resting Zoom | Cluster activities (50 km haversine), fit to dominant cluster | P1 | ✅ |
| Click-to-fly | Click activity card → fly map to that stop | P1 | ✅ |
| Click-to-deselect | Click map / press ESC → return to resting cluster | P1 | ✅ |
| Route Visualization | Per-mode polylines (Walk dashed green, Bike dashed blue, Drive solid orange, Flight great-circle violet) | P2 | ✅ |
| Per-day route grouping | Routes only connect activities within the same day | P2 | ✅ |
| Auto-fit Bounds | Fits the dominant cluster, not raw bounds | P0 | ✅ |
| Click to Add (map) | Click map to create activity | P2 | 🔲 |
| Marker Clustering (visual) | Visually cluster overlapping pins | P3 | 🔲 |

#### 3.1.5 Budget Tracking
| Feature | Description | Priority | Status |
|---------|-------------|----------|--------|
| Set Trip Budget | Define total budget | P1 | ✅ |
| Add Expenses | Cost per activity | P1 | ✅ |
| Currency Support | Multi-currency | P1 | ✅ |
| Running Total | Real-time spend calculation | P1 | ✅ |
| Category Breakdown | Pie chart of expenses | P2 | 🔲 |
| Daily Budget | Per-day spending limits | P2 | 🔲 |

**Budget Calculations:**
- Total Budget - Sum of all expenses = Remaining
- Per-category totals
- Per-day averages
- Currency conversion (use current rates)

#### 3.1.6 Export & Sharing
| Feature | Description | Priority | Status |
|---------|-------------|----------|--------|
| JSON Export | Backup data | P0 | 🔲 (tracked) |
| JSON Import | Restore data | P0 | 🔲 (tracked) |
| PDF Export | Printable itinerary | P1 | 🔲 (tracked) |
| Print View | Optimized for printing | P1 | 🔲 |
| Calendar Export | ICS format | P2 | 🔲 |
| Share Link | Read-only URL | P2 | 🔲 (tracked, depends on cloud sync) |

#### 3.1.7 Demo-mode Password Gate
| Feature | Description | Priority | Status |
|---------|-------------|----------|--------|
| Optional gate | `/trips`, `/trip/*`, upstream API routes require password when `DEMO_PASSWORD` is set | P1 | ✅ |
| Public hero | `/` and `/unlock` stay public | P1 | ✅ |
| Cookie-based session | 24h httpOnly cookie set on successful unlock | P1 | ✅ |
| API gate | Same middleware returns 401 for `/api/places/*`, `/api/routing/*`, `/api/photos/*` without the cookie | P1 | ✅ |
| Auto-disable | Gate is a no-op when `DEMO_PASSWORD` is unset (self-hosters keep open access) | P1 | ✅ |

### 3.2 Future Features (Phase 2+)

#### 3.2.1 Collaboration
- Real-time sync with Supabase
- Share trips with edit/view permissions
- Comments on activities
- Activity assignments to travelers

#### 3.2.2 AI Features
- Auto-generate itinerary from destination
- Smart suggestions based on preferences
- Trip summary generation

#### 3.2.3 Integrations
- Google Calendar sync
- Booking.com / Airbnb import
- Flight tracking
- Weather forecasts

---

## 4. User Flows

### 4.1 First-Time User Journey
```
1. Landing Page
   └─> "Create Your First Trip" CTA
       └─> Trip Creation Form
           ├─> Enter destination
           ├─> Select dates
           └─> Set budget (optional)
               └─> Trip Created
                   └─> Day 1 auto-generated
                       └─> Empty state with "Add Activity" prompt
```

### 4.2 Creating an Itinerary
```
User Flow:
1. Select day from tabs
2. Click "Add Activity"
3. Choose activity type
4. Search for place (optional)
5. Set time & duration (optional)
6. Add notes (optional)
7. Set cost (optional)
8. Save

Result: Activity appears in timeline + on map
```

### 4.3 Planning with Map
```
User Flow:
1. Open trip
2. View map showing current activities
3. Search for new place
4. Review place details
5. Click "Add to Day"
6. Select which day
7. Activity created with place pre-filled
```

### 4.4 Budget Management
```
User Flow:
1. Set total trip budget
2. Add costs to activities during planning
3. View budget summary anytime
4. See breakdown by category
5. Adjust as needed
```

---

## 5. Technical Architecture

### 5.1 Tech Stack

#### Frontend
| Category | Technology | Version |
|----------|------------|---------|
| Framework | Next.js (App Router + Edge middleware) | 14.x |
| Language | TypeScript | 5.x |
| Styling | Tailwind CSS, semantic CSS vars | 3.x |
| State Management | Zustand (`persist` to localStorage) | 4.x |
| Maps | Mapbox GL JS via `react-map-gl/mapbox` | mapbox-gl 3.x |
| Drag & Drop | @dnd-kit/core + @dnd-kit/sortable | 6.x |
| Dates | date-fns | 3.x |
| Icons | Lucide React | 0.x |

#### Server-side providers (proxied through Next.js Route Handlers)
| Category | Provider | Notes |
|----------|----------|-------|
| Geocoding (POI / address / postcode) | Mapbox Search Box | Primary when `NEXT_PUBLIC_MAPBOX_TOKEN` set |
| Geocoding (fallback) | OpenStreetMap Nominatim | Always available, used when no Mapbox token |
| Directions / per-mode timing | Mapbox Directions | Primary when token set; OSRM demo as last resort |
| Airport codes | Bundled `app/lib/airports.json` | ~110 major airports, IATA + ICAO + lat/lng |
| Photos | Unsplash | Server-side via `UNSPLASH_ACCESS_KEY`, 50 req/hr free tier |

Each server route ships an in-memory cache (`Map`) with TTL, in-flight
dedup, soft-fail on upstream timeout, and (for Unsplash) a sliding-window
40 req/hr ceiling. Fallback (locally-computed straight-line) route segments
are explicitly flagged and skipped from caching so a brief outage doesn't
strand stale lines.

#### Future / not yet adopted
| Category | Technology |
|----------|------------|
| Cloud Database | Supabase (PostgreSQL) — opt-in sync |
| Auth | Supabase Auth — when sync lands |
| Real-time | Supabase Realtime |
| Storage | Supabase Storage (cover images, attachments) |

### 5.2 Data Architecture

#### Storage Strategy
- **Primary**: LocalStorage (offline-first), keyed `tinerari-storage`.
- **Backup**: JSON export/import (planned, tracked).
- **Sync**: Optional Supabase for multi-device (planned, tracked).

#### State Management
```typescript
// Zustand Store Structure
interface TripStore {
  // State
  trips: Trip[];
  currentTripId: string | null;
  currentDayId: string | null;
  
  // Actions
  addTrip: (trip: Omit<Trip, 'id'>) => void;
  updateTrip: (id: string, updates: Partial<Trip>) => void;
  deleteTrip: (id: string) => void;
  setCurrentTrip: (id: string | null) => void;
  
  addDay: (tripId: string, day: Omit<Day, 'id'>) => void;
  addActivity: (dayId: string, activity: Omit<Activity, 'id'>) => void;
  updateActivity: (id: string, updates: Partial<Activity>) => void;
  reorderActivities: (dayId: string, newOrder: string[]) => void;
  
  // Persistence
  exportData: () => string;
  importData: (json: string) => void;
}
```

### 5.3 API Integrations

#### OpenStreetMap Nominatim
```typescript
// Search Places
GET https://nominatim.openstreetmap.org/search?q={query}&format=json&limit=5

// Reverse Geocoding
GET https://nominatim.openstreetmap.org/reverse?lat={lat}&lon={lon}&format=json
```

**Rate Limits:** 1 request/second (respectful usage)

### 5.4 Project Structure

```
tinerari/
├── app/
│   ├── page.tsx                    # Landing / Trip list
│   ├── layout.tsx                  # Root layout
│   ├── globals.css                 # Global styles
│   │
│   ├── trip/
│   │   └── [id]/
│   │       ├── page.tsx            # Trip detail view
│   │       └── layout.tsx          # Trip layout
│   │
│   ├── components/
│   │   ├── ui/                     # shadcn components
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── input.tsx
│   │   │   ├── tabs.tsx
│   │   │   └── scroll-area.tsx
│   │   │
│   │   ├── trip/
│   │   │   ├── TripList.tsx        # Trip cards grid
│   │   │   ├── TripCard.tsx        # Individual trip card
│   │   │   └── TripForm.tsx        # Create/edit trip form
│   │   │
│   │   ├── itinerary/
│   │   │   ├── DayTabs.tsx         # Day navigation tabs
│   │   │   ├── ItineraryTimeline.tsx
│   │   │   ├── ActivityCard.tsx
│   │   │   ├── ActivityForm.tsx
│   │   │   └── DayHeader.tsx
│   │   │
│   │   ├── map/
│   │   │   ├── TripMap.tsx         # Main map component
│   │   │   ├── PlaceMarker.tsx
│   │   │   ├── ActivityMarker.tsx
│   │   │   └── MapPopup.tsx
│   │   │
│   │   ├── places/
│   │   │   ├── PlaceSearch.tsx     # Search input + results
│   │   │   ├── PlaceCard.tsx
│   │   │   └── PlaceDetails.tsx
│   │   │
│   │   └── budget/
│   │       ├── BudgetSummary.tsx
│   │       └── BudgetChart.tsx
│   │
│   ├── lib/
│   │   ├── store.ts                # Zustand store
│   │   ├── nominatim.ts            # Nominatim API client
│   │   ├── utils.ts                # Utility functions
│   │   └── currencies.ts           # Currency definitions
│   │
│   ├── types/
│   │   └── index.ts                # TypeScript definitions
│   │
│   └── hooks/
│       ├── useLocalStorage.ts
│       └── useTripStats.ts
│
├── public/
│   └── markers/                    # Map marker icons
│
├── components.json                 # shadcn config
├── next.config.js
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

---

## 6. UI/UX Design

### 6.1 Design Principles
1. **Clarity First**: Every action should be obvious
2. **Progressive Disclosure**: Advanced options hidden until needed
3. **Offline-First**: App works without internet
4. **Responsive**: Usable on phone, tablet, desktop
5. **Fast**: Actions feel instant (<100ms feedback)

### 6.2 Color Palette
```css
/* Primary: Warm Stone */
--stone-50: #fafaf9;
--stone-100: #f5f5f4;
--stone-200: #e7e5e4;
--stone-300: #d6d3d1;
--stone-400: #a8a29e;
--stone-500: #78716c;
--stone-600: #57534e;
--stone-700: #44403c;
--stone-800: #292524;
--stone-900: #1c1917;

/* Accent Colors by Activity Type */
--sightseeing: #8b5cf6;    /* Violet */
--food: #f59e0b;           /* Amber */
--transport: #3b82f6;      /* Blue */
--accommodation: #10b981;  /* Emerald */
--shopping: #ec4899;       /* Pink */
--entertainment: #f43f5e;  /* Rose */
--outdoor: #22c55e;        /* Green */
```

### 6.3 Layout Specifications

#### Desktop (>1024px)
```
┌─────────────────────────────────────────────────────┐
│  Header (Trip Title, Dates, Actions)               │
├─────────────────────────────────────────────────────┤
│  Day 1 │ Day 2 │ Day 3 │ Day 4 │ ...  (+ Add Day)  │ ← Day Tabs
├────────────────┬────────────────────────────────────┤
│                │                                    │
│  Itinerary     │         Map                        │
│  Timeline      │         (60% width)                │
│  (40% width)   │                                    │
│                │                                    │
│  [Activity]    │         🗺️                        │
│  [Activity]    │         Markers                    │
│  [Activity]    │                                    │
│                │                                    │
├────────────────┴────────────────────────────────────┤
│  Budget: $1,200 / $2,000 spent (60%)               │
└─────────────────────────────────────────────────────┘
```

#### Tablet (768px - 1024px)
- Stack itinerary and map vertically
- Full-width tabs

#### Mobile (<768px)
- Single column
- Map in collapsible drawer
- Bottom sheet for forms

### 6.4 Component Specifications

#### Trip Card
- Cover image (16:9 aspect ratio)
- Title + destination
- Date range
- Progress indicator (activities planned / days)
- Budget status bar

#### Activity Card
- Activity type icon (colored)
- Time (if set)
- Title
- Place name (if set)
- Cost (if set)
- Drag handle (reorder)
- Edit/delete actions on hover

#### Day Tab
- Day number
- Date (Mon 12)
- Activity count badge
- Active state highlight

---

## 7. Performance Requirements

### 7.1 Load Performance
- **First Contentful Paint**: <1.5s
- **Time to Interactive**: <3s
- **Lighthouse Score**: >90

### 7.2 Runtime Performance
- Activity drag-and-drop: 60fps
- Map interactions: <50ms response
- Search results: <500ms

### 7.3 Data Performance
- LocalStorage operations: <10ms
- Full trip export: <100ms for 100 activities
- Import 1000 activities: <2s

---

## 8. Security & Privacy

### 8.1 Data Storage
- All trip data lives in browser LocalStorage; nothing leaves the device
  unless the user explicitly opts in to cloud sync (not yet shipped).
- No tracking, no analytics, no telemetry.
- Future cloud sync will be opt-in and use user-controlled credentials.

### 8.2 Provider tokens
- `NEXT_PUBLIC_MAPBOX_TOKEN` is intentionally exposed to the client (Mapbox
  GL JS needs it to render tiles + the globe). Mapbox treats public tokens
  as scoped — restrict by URL in the Mapbox dashboard.
- `UNSPLASH_ACCESS_KEY` stays server-only (`process.env`) and is read only
  by `/api/photos/unsplash`. Client never sees it.
- All upstream calls go through Next.js Route Handlers so we control
  caching, retry, and rate limiting in one place.

### 8.3 Demo-mode password gate
- When `DEMO_PASSWORD` is set on the server, the Edge middleware redirects
  unauthenticated visitors from `/trips`, `/trip/*` to `/unlock`, and
  returns 401 from `/api/places/*`, `/api/routing/*`, `/api/photos/*`.
- `/api/unlock` validates the password, sets an `httpOnly`, `sameSite=lax`,
  24h cookie. `secure` flag is set in production.
- The hero `/` and `/unlock` itself stay public so the marketing surface
  is reachable.
- `DEMO_PASSWORD` unset → middleware passes everything through, no gate.
  This is a **shared-secret** gate suitable for sharing a deploy with a
  small audience; it is **not user authentication** and stores no
  per-user state.

### 8.4 API resilience
- Every server proxy soft-fails on upstream timeout / non-2xx by returning
  empty data (or null for reverse-geocode), never a 500.
- Mapbox Search Box fetch wrapped with AbortController (5s ceiling).
- Unsplash bounded by a sliding-window 40 req/hr ceiling (under the free
  tier's 50/hr).

### 8.5 Transport
- HTTPS only in production.

---

## 9. Implementation Roadmap

### Phase 1: Core MVP — ✅ Shipped
- [x] Next.js 14 + Tailwind setup
- [x] Trip CRUD + day generation + day add/remove
- [x] Activity CRUD with drag-and-drop reordering (@dnd-kit)
- [x] LocalStorage persistence via Zustand
- [x] Place search via Mapbox Search Box (POI / address / postcode)
  with airport-code lookup and Nominatim fallback
- [x] Budget tracking (per-activity costs + day totals + trip total)
- [x] Activity types with in-card type picker

### Phase 2: Map + UX polish — ✅ Shipped
- [x] Mapbox GL `dark-v11` map with per-day route polylines
- [x] Per-mode routing (Walk / Bike / Drive / Flight) with user override
- [x] Smart cluster resting zoom + click-to-fly + ESC-to-reset
- [x] Time UX: start→end ranges, NL duration, day totals, overlap warnings
- [x] Mapbox GL globe hero on `/` with auto-rotation
- [x] Unsplash thumbnails with TTL cache + rate limit
- [x] Dark theme as default via semantic CSS variables

### Phase 3: Deployment — ✅ Shipped
- [x] Server-side API routes for all upstream providers
- [x] Soft-fail caches + fallback non-caching
- [x] Demo-password gate via Edge middleware
- [x] Vercel-friendly, env-var-driven deployment

### Phase 4: Persistence & sharing — 🔲 Tracked
- [ ] JSON import / export
- [ ] Trip metadata edit (rename, reschedule, change budget)
- [ ] Optional Supabase cloud sync (auth + RLS-scoped trip rows)
- [ ] Read-only share links (depends on cloud sync)
- [ ] Print / PDF export
- [ ] Calendar (ICS) export

### Phase 5: Tests + AI — 🔲 Tracked
- [ ] Vitest + React Testing Library (zero coverage today)
- [ ] AI itinerary draft generation
- [ ] Smart suggestions based on destination + dates

### Phase 6: Collaboration (Future)
- [ ] Supabase integration
- [ ] User accounts
- [ ] Real-time sync
- [ ] Share links

---

## 10. Open Questions

1. Should we support recurring trips (templates)?
2. Do we need offline map tiles?
3. Should activities have sub-tasks/checklists?
4. Weather integration priority?
5. Mobile app (React Native) in future?

---

## 11. Appendix

### 11.1 Glossary
- **Trip**: A complete travel plan with multiple days
- **Day**: A single day within a trip
- **Activity**: A scheduled event within a day
- **Place**: A physical location (POI)
- **Itinerary**: The complete day-by-day plan

### 11.2 References
- Wanderlog (competitor): https://wanderlog.com
- TripIt (competitor): https://www.tripit.com
- Google Trips (discontinued, reference UX)

### 11.3 License
MIT License - Open source, self-hostable

---

**Document Version**: 3.0
**Last Updated**: 2026-05-09
**Author**: Ayoola Salako

### Changelog vs v2.0
- Phases 1-3 marked shipped; Phase 4-6 reflect current backlog tracked in
  GitHub issues.
- Map stack: Leaflet → Mapbox GL.
- Geocoding stack: Nominatim-only → Mapbox Search Box (primary) +
  Nominatim (fallback) + bundled airports + postcode support.
- Routing: OSRM-only (car-profile-only on the demo server) → Mapbox
  Directions per-mode with OSRM as last-resort fallback.
- Activity types collapsed from 8 → 7 (Entertainment + Outdoor merged
  into Activity).
- Trip creation flow simplified to name + date; destination derived from
  first placed activity.
- Theme: warm cream light → dark default with semantic CSS vars.
- Added: drag-and-drop, time UX (NL duration, ranges, overlaps, day
  totals), in-card type picker, per-mode travel chips, Unsplash photos,
  smart cluster resting zoom, click-to-focus, day add/remove.
- Added: server-side proxy routes with caching + rate limiting +
  soft-fail; fallback non-caching; demo-password gate via Edge middleware.
