# TripFlow - Wanderlog Clone

A comprehensive, self-hosted trip planning application with day-by-day itinerary management, map visualization, and collaborative features.

![TripFlow Screenshot](screenshot.png)

## Features

### Core Trip Management
- ✅ Create, edit, and delete trips
- ✅ Set trip dates, destinations, and budgets
- ✅ Automatic day generation based on date range
- ✅ Trip list with budget tracking overview

### Day-by-Day Itinerary
- ✅ Create days within a trip
- ✅ Add activities to each day
- ✅ Drag-and-drop reordering (UI ready, integration pending)
- ✅ Time-based scheduling (start time, duration)
- ✅ Activity types: sightseeing, food, transport, accommodation, shopping, custom

### Places & Search
- ✅ Search places via OpenStreetMap Nominatim API
- ✅ Save places with metadata (name, address, coordinates)
- ✅ Add places to itinerary activities
- ✅ Free place search without API keys

### Map Integration
- ✅ Interactive map (Leaflet.js)
- ✅ Show all places for a trip or specific day
- ✅ Click markers to see activity details
- ✅ Auto-fit map bounds to show all activities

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
- **Maps**: Leaflet.js + React-Leaflet
- **State**: Zustand with persistence
- **Forms**: React Hook Form ready
- **Date Handling**: date-fns
- **Icons**: Lucide React

## Quick Start

### Prerequisites
- Node.js 18+
- npm or yarn

### Installation

1. Clone or download this repository:
```bash
cd tripflow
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

## Project Structure

```
app/
├── components/
│   ├── trip/           # Trip list and cards
│   ├── itinerary/      # Day tabs, timeline, activity form
│   ├── map/            # Leaflet map component
│   ├── places/         # Place search
│   └── ui/             # Reusable UI components
├── lib/
│   ├── store.ts        # Zustand store
│   ├── nominatim.ts    # OSM API client
│   └── utils.ts        # Utility functions
├── types/
│   └── index.ts        # TypeScript interfaces
├── trip/[id]/
│   └── page.tsx        # Trip detail page
├── page.tsx          # Home / trip list
├── layout.tsx        # Root layout
└── globals.css       # Global styles
```

## Data Models

### Trip
- id, title, destination, description
- startDate, endDate
- budget, currency
- days[]

### Day
- id, tripId, date
- activities[]
- notes

### Activity
- id, dayId, placeId
- title, type, startTime, duration
- notes, cost, currency
- order, place

### Place
- id, name, address
- lat, lng, osmId
- type, phone, website

## Roadmap

### Phase 1: Core (Completed ✅)
- Trip CRUD
- Day management
- Activity CRUD
- LocalStorage persistence
- Basic map
- Place search

### Phase 2: Polish (In Progress)
- [ ] Drag-and-drop activity reordering (@dnd-kit)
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

- Maps: © OpenStreetMap contributors
- Geocoding: Nominatim
- Icons: Lucide React
- Inspired by: Wanderlog
