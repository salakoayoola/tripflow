# Tinerari — Every day, plotted.

A comprehensive, self-hosted trip planning application with day-by-day itinerary management, map visualization, and offline-first local persistence.

## Features

### Core Trip Management
- ✅ Create, edit, and delete trips
- ✅ Set trip dates, destinations, and budgets
- ✅ Automatic day generation based on date range
- ✅ Trip list with budget tracking overview

### Day-by-Day Itinerary
- ✅ Create days within a trip
- ✅ Add activities to each day
- ✅ Time-based scheduling (start time, duration)
- ✅ Activity types: sightseeing, food, transport, accommodation, shopping, entertainment, outdoor, custom

### Places & Search
- ✅ Smart place search via server-side geocoding routes (Mapbox when configured, Nominatim fallback)
- ✅ Save places with metadata (name, address, coordinates)
- ✅ Add places to itinerary activities
- ✅ Airport code support (`TIA`, `JFK`, …) via bundled airport dataset

### Map Integration
- ✅ Interactive map (Mapbox GL via `react-map-gl`)
- ✅ Show all places for a trip or specific day
- ✅ Click markers to see activity details
- ✅ Auto-fit map bounds + route lines between stops

### Budget Tracking
- ✅ Set overall trip budget
- ✅ Add costs per activity
- ✅ Running total and remaining budget display
- ✅ Visual budget progress bars

### Data Persistence
- ✅ LocalStorage for offline-first experience
- ✅ Zustand for state management
- ✅ Data survives page refreshes

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: Custom (shadcn/ui inspired)
- **Maps**: Mapbox GL + react-map-gl
- **State**: Zustand with persistence
- **API Layer**: Next.js Route Handlers with caching/retry for geocoding/routing/photos
- **Date Handling**: date-fns
- **Icons**: Lucide React

## Quick Start

### Prerequisites
- Node.js 18+
- npm or yarn

### Installation

1. Clone or download this repository:
```bash
cd tinerari
```

2. Install dependencies:
```bash
npm install
```

3. Run the development server:
```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser

### Build for Production

```bash
npm run build
npm start
```

### Configuration (optional)

Copy `.env.example` to `.env.local` and fill in any of the optional keys:

```bash
cp .env.example .env.local
```

| Variable | Effect |
|----------|--------|
| `NEXT_PUBLIC_MAPBOX_TOKEN` | Recommended. Switches place search from OpenStreetMap Nominatim to Mapbox — multilingual results, IATA-aware airport search (`TIA`, `JFK`, …), better English coverage for hotels and restaurants. Free tier: 100k req/month. Get one at https://account.mapbox.com. |
| `UNSPLASH_ACCESS_KEY` | Recommended for photo thumbnails (server-side). Free tier: 50 req/hour. Get one at https://unsplash.com/developers. |
| `NEXT_PUBLIC_UNSPLASH_ACCESS_KEY` | Backwards-compatible fallback if server-only key is not set. |

Without any keys the app works as a pure offline-first OSM client: place search
falls back to Nominatim, photos don't render. The bundled airports JSON
([app/lib/airports.json](app/lib/airports.json)) handles ~110 major IATA codes
even with no Mapbox token.

## Project Structure

```
app/
├── components/
│   ├── trip/           # Trip list and cards
│   ├── itinerary/      # Day tabs and timeline
│   ├── map/            # Mapbox map component
│   ├── places/         # Place search
│   └── ui/             # Reusable UI components
├── lib/
│   ├── store.ts        # Zustand store
│   ├── nominatim.ts    # Client wrappers for internal geocoding API
│   ├── routing.ts      # Client wrappers for internal routing API
│   ├── unsplash.ts     # Client wrappers for internal photo API
│   ├── server/         # Provider integrations (Nominatim/Mapbox/OSRM/Unsplash)
│   └── utils.ts        # Utility functions
├── types/
│   └── index.ts        # TypeScript interfaces
├── trip/[id]/
│   └── page.tsx        # Trip detail page
├── page.tsx          # Home / trip list
├── layout.tsx        # Root layout
└── globals.css       # Global styles
```

## Roadmap

### Phase 1: Core (Completed ✅)
- Trip CRUD
- Day management
- Activity CRUD
- LocalStorage persistence
- Basic map
- Place search

### Phase 2: Polish (In Progress)
- [x] Drag-and-drop activity reordering (@dnd-kit)
- [ ] Activity time conflicts detection
- [ ] Export itinerary to PDF
- [ ] Print-friendly view
- [ ] Export to calendar (ICS)

### Phase 3: Backend (Optional)
- [ ] Supabase integration
- [ ] User authentication
- [ ] Real-time sync
- [ ] Share read-only links
- [ ] Mobile app (React Native)

### Phase 4: Advanced
- [ ] Route optimization
- [ ] Travel time estimation
- [ ] Weather integration
- [ ] Photo uploads
- [ ] Collaboration/permissions

## Contributing

This is a personal project, but feel free to fork and customize for your needs!

## License

MIT License - feel free to use this for personal or commercial projects.

## Credits

- Maps: Mapbox + © OpenStreetMap contributors
- Geocoding: Mapbox / Nominatim
- Icons: Lucide React
