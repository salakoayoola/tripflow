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
| Create Trip | Create new trip with title, destination, dates | P0 | ✅ |
| Edit Trip | Modify trip metadata | P0 | ✅ |
| Delete Trip | Remove trip with confirmation | P0 | ✅ |
| Trip List View | Dashboard showing all trips with thumbnails | P0 | ✅ |
| Trip Duplication | Clone existing trip as template | P1 | 🔲 |
| Trip Templates | Pre-built itineraries for popular destinations | P2 | 🔲 |

**Trip Metadata Fields:**
- Title (required, max 100 chars)
- Destination (required, location search)
- Start Date & End Date (required, date picker)
- Description (optional, textarea)
- Cover Image (optional, URL or upload)
- Budget Limit (optional, number with currency)
- Currency (default: USD, dropdown)
- Trip Status (planning, active, completed)

#### 3.1.2 Day-by-Day Itinerary
| Feature | Description | Priority | Status |
|---------|-------------|----------|--------|
| Auto-generate Days | Create days based on trip duration | P0 | ✅ |
| Day Navigation | Tab or sidebar navigation between days | P0 | ✅ |
| Add Activity | Create activity with details | P0 | ✅ |
| Edit Activity | Modify activity properties | P0 | ✅ |
| Delete Activity | Remove with undo option | P0 | ✅ |
| Drag-and-Drop Reordering | Reorder activities within day | P1 | 🔲 |
| Time Scheduling | Set start time and duration | P1 | 🔲 |
| Activity Types | Categorize activities | P0 | ✅ |
| Day Notes | Free-text notes for each day | P1 | 🔲 |

**Activity Types:**
- 🏛️ Sightseeing (museums, landmarks, tours)
- 🍽️ Food & Dining (restaurants, cafes, bars)
- 🚗 Transport (flights, trains, car rental)
- 🏨 Accommodation (hotels, Airbnb)
- 🛍️ Shopping (markets, stores)
- 🎭 Entertainment (shows, events, nightlife)
- 🌳 Outdoor (hiking, beaches, parks)
- 📝 Custom (anything else)

**Activity Fields:**
- Title (required)
- Type (required, select from above)
- Place/Location (optional, link to place)
- Start Time (optional, time picker)
- Duration (optional, minutes)
- Notes (optional, rich text)
- Cost (optional, amount + currency)
- Booking Reference (optional)

#### 3.1.3 Places & Search
| Feature | Description | Priority | Status |
|---------|-------------|----------|--------|
| Place Search | Search locations via Nominatim | P0 | ✅ |
| Place Details | View place information | P0 | ✅ |
| Save Places | Store places in trip | P0 | ✅ |
| Add to Itinerary | Quick-add place to day | P0 | ✅ |
| Custom Places | Add places not in database | P1 | 🔲 |
| Place Photos | Display images if available | P2 | 🔲 |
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
| Interactive Map | Leaflet.js with zoom/pan | P0 | ✅ |
| Activity Markers | Show all activities for day | P0 | ✅ |
| Place Markers | Show saved places | P0 | ✅ |
| Click to Add | Click map to create activity | P1 | 🔲 |
| Route Visualization | Lines between activities | P2 | 🔲 |
| Marker Clustering | Group nearby markers | P2 | 🔲 |
| Map Styles | Different tile layers | P2 | 🔲 |
| Auto-fit Bounds | Center map on activities | P0 | ✅ |

**Map Features:**
- Color-coded markers by activity type
- Popup on click showing activity/place details
- Quick actions in popup (edit, delete, navigate)
- Day filtering (show only selected day's activities)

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
| PDF Export | Printable itinerary | P1 | 🔲 |
| JSON Export | Backup data | P0 | 🔲 |
| JSON Import | Restore data | P0 | 🔲 |
| Calendar Export | ICS format | P2 | 🔲 |
| Print View | Optimized for printing | P1 | 🔲 |
| Share Link | Read-only URL | P2 | 🔲 |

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
| Framework | Next.js | 14.x |
| Language | TypeScript | 5.x |
| Styling | Tailwind CSS | 3.x |
| UI Components | shadcn/ui | Latest |
| State Management | Zustand | 4.x |
| Maps | Leaflet + React-Leaflet | 1.9.x |
| Drag & Drop | @dnd-kit | 6.x |
| Forms | React Hook Form + Zod | 7.x + 3.x |
| Dates | date-fns | 3.x |
| Icons | Lucide React | 0.x |

#### Backend (Phase 2)
| Category | Technology |
|----------|------------|
| Database | Supabase (PostgreSQL) |
| Auth | Supabase Auth |
| Real-time | Supabase Realtime |
| Storage | Supabase Storage |

### 5.2 Data Architecture

#### Storage Strategy
- **Primary**: LocalStorage (offline-first)
- **Sync**: Optional Supabase for multi-device
- **Backup**: JSON export/import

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
- All data stored locally by default
- No tracking or analytics without consent
- Optional cloud sync with user-controlled keys

### 8.2 API Security
- No API keys required for Nominatim
- Rate limiting respected (1 req/sec)
- HTTPS only

---

## 9. Implementation Roadmap

### Phase 1: Core MVP (Weeks 1-2)
- [x] Project setup with Next.js + Tailwind + shadcn
- [x] Basic trip CRUD
- [x] Day generation
- [x] Activity CRUD
- [x] LocalStorage persistence
- [x] Basic map integration

### Phase 2: Essential Features (Weeks 3-4)
- [ ] Place search with Nominatim
- [ ] Drag-and-drop reordering
- [ ] Activity types with icons
- [ ] Budget tracking
- [ ] Responsive design polish

### Phase 3: Polish & Export (Weeks 5-6)
- [ ] PDF export
- [ ] JSON import/export
- [ ] Print styles
- [ ] Empty states & onboarding
- [ ] Performance optimization

### Phase 4: Collaboration (Future)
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

**Document Version**: 2.0  
**Last Updated**: 2026-04-21  
**Author**: Ayoola Salako
