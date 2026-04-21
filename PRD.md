# Wanderlog Clone - Product Requirements Document

## Project Name: **TripFlow** (working title)

## Overview
A comprehensive, self-hosted trip planning application with day-by-day itinerary management, map visualization, and collaborative features.

---

## Core Features

### 1. Trip Management
- Create/edit/delete trips
- Trip metadata: title, destination, dates, cover image
- Trip status: planning, active, completed

### 2. Day-by-Day Itinerary
- Create days within a trip
- Add activities to each day
- Drag-and-drop reordering of activities
- Time-based scheduling (start time, duration)
- Activity types: sightseeing, food, transport, accommodation, custom

### 3. Places & Search
- Search places via OpenStreetMap Nominatim API
- Save places with metadata (name, address, coordinates, notes, photos)
- Add places to itinerary days
- Place details: rating, opening hours, website, phone

### 4. Map Integration
- Interactive map (Leaflet.js)
- Show all places for a trip
- Route visualization between activities
- Click map to add place
- Color-coded markers by activity type

### 5. Budget Tracking
- Set overall trip budget
- Add costs per activity (amount, currency, category)
- Running total and remaining budget
- Expense breakdown by category

### 6. Export & Share
- Export itinerary as PDF
- Share read-only link
- Export to calendar (ICS format)
- Print-friendly view

### 7. Data Persistence
- LocalStorage for MVP (offline-first)
- Optional: Supabase backend for sync/collaboration
- Export/import JSON backup

---

## Tech Stack

### Frontend
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui
- **Maps**: Leaflet.js + React-Leaflet
- **Drag & Drop**: @dnd-kit
- **State**: Zustand
- **Forms**: React Hook Form + Zod

### Backend (Optional Phase 2)
- **Database**: Supabase (PostgreSQL + PostGIS)
- **Auth**: Supabase Auth
- **Real-time**: Supabase Realtime

### APIs
- **Place Search**: OpenStreetMap Nominatim
- **Geocoding**: Nominatim
- **Routing**: OpenRouteService (optional)

---

## Data Models

```typescript
interface Trip {
  id: string;
  title: string;
  destination: string;
  startDate: Date;
  endDate: Date;
  coverImage?: string;
  budget?: number;
  currency: string;
  days: Day[];
  createdAt: Date;
  updatedAt: Date;
}

interface Day {
  id: string;
  tripId: string;
  date: Date;
  activities: Activity[];
  notes?: string;
}

interface Activity {
  id: string;
  dayId: string;
  placeId: string;
  type: ActivityType;
  startTime?: string;
  duration?: number; // minutes
  notes?: string;
  cost?: number;
  currency: string;
  order: number;
}

interface Place {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  osmId?: string;
  phone?: string;
  website?: string;
  rating?: number;
  photos?: string[];
  notes?: string;
}

enum ActivityType {
  SIGHTSEEING = 'sightseeing',
  FOOD = 'food',
  TRANSPORT = 'transport',
  ACCOMMODATION = 'accommodation',
  SHOPPING = 'shopping',
  CUSTOM = 'custom'
}
```

---

## UI/UX Design

### Layout
- **Sidebar**: Trip list + quick actions
- **Main Area**: Day tabs + itinerary view
- **Right Panel**: Map (collapsible)

### Key Interactions
1. Create trip → Add days → Add activities
2. Search place → Add to day → Set time
3. Drag activity to reorder
4. Click map marker → View place → Add to itinerary
5. View budget summary → Add costs

### Responsive
- Desktop: 3-column (sidebar | itinerary | map)
- Tablet: 2-column (itinerary + map)
- Mobile: 1-column with tabs

---

## Project Structure

```
app/
├── page.tsx                    # Landing / Trip list
├── trip/
│   └── [id]/
│       ├── page.tsx            # Trip detail
│       └── layout.tsx          # Trip layout with sidebar
├── components/
│   ├── trip/
│   │   ├── TripCard.tsx
│   │   ├── TripForm.tsx
│   │   └── TripList.tsx
│   ├── itinerary/
│   │   ├── DayTabs.tsx
│   │   ├── ActivityCard.tsx
│   │   ├── ActivityForm.tsx
│   │   └── ItineraryTimeline.tsx
│   ├── map/
│   │   ├── TripMap.tsx
│   │   ├── PlaceMarker.tsx
│   │   └── RouteLine.tsx
│   ├── places/
│   │   ├── PlaceSearch.tsx
│   │   ├── PlaceCard.tsx
│   │   └── PlaceDetails.tsx
│   └── budget/
│       ├── BudgetSummary.tsx
│       └── ExpenseForm.tsx
├── hooks/
│   ├── useLocalStorage.ts
│   ├── useTrip.ts
│   └── usePlaceSearch.ts
├── lib/
│   ├── utils.ts
│   ├── store.ts                # Zustand store
│   └── nominatim.ts            # OSM API client
├── types/
│   └── index.ts
└── styles/
    └── globals.css
```

---

## Implementation Phases

### Phase 1: Core (MVP)
- [x] Project setup
- [ ] Trip CRUD
- [ ] Day management
- [ ] Activity CRUD with drag-drop
- [ ] LocalStorage persistence
- [ ] Basic map with markers

### Phase 2: Places & Search
- [ ] Place search via Nominatim
- [ ] Add places to activities
- [ ] Place details view
- [ ] Route visualization

### Phase 3: Polish
- [ ] Time scheduling
- [ ] Budget tracking
- [ ] Export/print
- [ ] Responsive design

### Phase 4: Backend (Optional)
- [ ] Supabase integration
- [ ] User auth
- [ ] Real-time sync
- [ ] Share links

---

## Dependencies

```bash
# Core
npx shadcn@latest init

# UI Components
npx shadcn add button card input dialog tabs scroll-area

# Maps
npm install leaflet react-leaflet @types/leaflet

# Drag & Drop
npm install @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities

# State & Form
npm install zustand react-hook-form zod @hookform/resolvers

# Utilities
npm install date-fns uuid @types/uuid
```

---

## Open Source Credits
- Maps: © OpenStreetMap contributors
- Geocoding: Nominatim
- Icons: Lucide React
