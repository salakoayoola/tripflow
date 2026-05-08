export interface Trip {
  id: string;
  title: string;
  destination: string;
  destinationLat?: number;
  destinationLng?: number;
  description?: string;
  startDate: string;
  endDate: string;
  coverImage?: string;
  budget?: number;
  currency: string;
  days: Day[];
  createdAt: string;
  updatedAt: string;
}

export interface Day {
  id: string;
  tripId: string;
  date: string;
  activities: Activity[];
  notes?: string;
}

export interface Activity {
  id: string;
  dayId: string;
  placeId?: string;
  type: ActivityType;
  title: string;
  startTime?: string;
  duration?: number; // minutes
  notes?: string;
  cost?: number;
  currency: string;
  order: number;
  place?: Place;
  /**
   * User-chosen transit mode for the segment that *leaves* this activity.
   * When undefined, the routing layer auto-infers from distance.
   */
  transitMode?: 'walking' | 'cycling' | 'driving' | 'flight';
}

export interface Place {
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
  type?: string;
}

export enum ActivityType {
  SIGHTSEEING = 'sightseeing',
  FOOD = 'food',
  TRANSPORT = 'transport',
  ACCOMMODATION = 'accommodation',
  SHOPPING = 'shopping',
  ACTIVITY = 'activity',
  CUSTOM = 'custom'
}

export const ActivityTypeLabels: Record<ActivityType, string> = {
  [ActivityType.SIGHTSEEING]: 'Sightseeing',
  [ActivityType.FOOD]: 'Food & Drink',
  [ActivityType.TRANSPORT]: 'Transport',
  [ActivityType.ACCOMMODATION]: 'Accommodation',
  [ActivityType.SHOPPING]: 'Shopping',
  [ActivityType.ACTIVITY]: 'Activity',
  [ActivityType.CUSTOM]: 'Custom'
};

export const ActivityTypeColors: Record<ActivityType, string> = {
  [ActivityType.SIGHTSEEING]: 'bg-blue-500',
  [ActivityType.FOOD]: 'bg-orange-500',
  [ActivityType.TRANSPORT]: 'bg-gray-500',
  [ActivityType.ACCOMMODATION]: 'bg-purple-500',
  [ActivityType.SHOPPING]: 'bg-pink-500',
  [ActivityType.ACTIVITY]: 'bg-green-500',
  [ActivityType.CUSTOM]: 'bg-stone-500'
};

export interface NominatimResult {
  place_id: number;
  licence: string;
  osm_type: string;
  osm_id: number;
  boundingbox: [string, string, string, string];
  lat: string;
  lon: string;
  display_name: string;
  class: string;
  type: string;
  importance: number;
  icon?: string;
  address?: {
    house_number?: string;
    road?: string;
    suburb?: string;
    city?: string;
    town?: string;
    village?: string;
    county?: string;
    state?: string;
    country?: string;
    postcode?: string;
  };
  namedetails?: {
    name?: string;
    [key: string]: string | undefined;
  };
  extratags?: {
    wikimedia_commons?: string;
    wikipedia?: string;
    population?: string;
    [key: string]: string | undefined;
  };
}
