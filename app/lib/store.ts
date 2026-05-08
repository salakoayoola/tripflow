import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Trip, Day, Activity, Place } from '../types';
import { v4 as uuidv4 } from 'uuid';
import { addDays, format, parseISO } from 'date-fns';

interface TripStore {
  trips: Trip[];
  currentTripId: string | null;
  currentDayId: string | null;
  /** Activity that should be highlighted + flown-to on the map. Cleared by setting null. */
  focusedActivityId: string | null;

  // Trip actions
  createTrip: (trip: Omit<Trip, 'id' | 'days' | 'createdAt' | 'updatedAt' | 'endDate' | 'currency'> & { endDate?: string; currency?: string }) => string;
  updateTrip: (id: string, updates: Partial<Trip>) => void;
  deleteTrip: (id: string) => void;
  setCurrentTrip: (id: string | null) => void;

  // Day actions
  addDay: (tripId: string, date: string) => string;
  appendDay: (tripId: string) => string | null;
  updateDay: (tripId: string, dayId: string, updates: Partial<Day>) => void;
  deleteDay: (tripId: string, dayId: string) => void;
  setCurrentDay: (dayId: string | null) => void;

  // Activity actions
  addActivity: (tripId: string, dayId: string, activity: Omit<Activity, 'id' | 'order'>) => string;
  updateActivity: (tripId: string, dayId: string, activityId: string, updates: Partial<Activity>) => void;
  deleteActivity: (tripId: string, dayId: string, activityId: string) => void;
  reorderActivities: (tripId: string, dayId: string, activityIds: string[]) => void;
  setFocusedActivity: (id: string | null) => void;
  
  // Place actions
  addPlaceToActivity: (tripId: string, dayId: string, activityId: string, place: Place) => void;
  removePlaceFromActivity: (tripId: string, dayId: string, activityId: string) => void;
  
  // Budget
  updateTripBudget: (tripId: string, budget: number) => void;
  getTripTotalCost: (tripId: string) => number;
  getDayTotalCost: (tripId: string, dayId: string) => number;
}

export const useTripStore = create<TripStore>()(
  persist(
    (set, get) => ({
      trips: [],
      currentTripId: null,
      currentDayId: null,
      focusedActivityId: null,

      createTrip: (tripData) => {
        const id = uuidv4();
        const now = new Date().toISOString();
        
        // Generate days based on date range
        // Default end date: start + 3 days if not provided
        const days: Day[] = [];
        const startDate = parseISO(tripData.startDate);
        const endDate = tripData.endDate ? parseISO(tripData.endDate) : addDays(startDate, 3);
        const endDateStr = tripData.endDate || format(endDate, 'yyyy-MM-dd');
        const diffDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        
        for (let i = 0; i < diffDays; i++) {
          const date = format(addDays(startDate, i), 'yyyy-MM-dd');
          days.push({
            id: uuidv4(),
            tripId: id,
            date,
            activities: []
          });
        }
        
        const newTrip: Trip = {
          ...tripData,
          id,
          endDate: endDateStr,
          days,
          currency: tripData.currency || 'USD',
          createdAt: now,
          updatedAt: now
        };
        
        set((state) => ({
          trips: [...state.trips, newTrip],
          currentTripId: id,
          currentDayId: days[0]?.id || null
        }));

        
        return id;
      },

      updateTrip: (id, updates) => {
        set((state) => ({
          trips: state.trips.map((trip) =>
            trip.id === id
              ? { ...trip, ...updates, updatedAt: new Date().toISOString() }
              : trip
          )
        }));
      },

      deleteTrip: (id) => {
        set((state) => ({
          trips: state.trips.filter((trip) => trip.id !== id),
          currentTripId: state.currentTripId === id ? null : state.currentTripId
        }));
      },

      setCurrentTrip: (id) => {
        const trip = get().trips.find((t) => t.id === id);
        set({
          currentTripId: id,
          currentDayId: trip?.days[0]?.id || null
        });
      },

      addDay: (tripId, date) => {
        const id = uuidv4();
        const newDay: Day = {
          id,
          tripId,
          date,
          activities: []
        };

        set((state) => ({
          trips: state.trips.map((trip) => {
            if (trip.id !== tripId) return trip;
            const days = [...trip.days, newDay];
            // Keep trip.endDate in sync with the latest day.
            const latest = days.reduce((max, d) => (d.date > max ? d.date : max), trip.endDate);
            return { ...trip, days, endDate: latest, updatedAt: new Date().toISOString() };
          })
        }));

        return id;
      },

      appendDay: (tripId) => {
        const trip = get().trips.find((t) => t.id === tripId);
        if (!trip) return null;
        // Date for the new day = (latest existing date) + 1, or trip.startDate
        // if days are somehow empty.
        const latest = trip.days.length > 0
          ? trip.days.reduce((max, d) => (d.date > max ? d.date : max), trip.days[0].date)
          : trip.startDate;
        const nextDate = format(addDays(parseISO(latest), 1), 'yyyy-MM-dd');
        return get().addDay(tripId, nextDate);
      },

      updateDay: (tripId, dayId, updates) => {
        set((state) => ({
          trips: state.trips.map((trip) =>
            trip.id === tripId
              ? {
                  ...trip,
                  days: trip.days.map((day) =>
                    day.id === dayId ? { ...day, ...updates } : day
                  ),
                  updatedAt: new Date().toISOString()
                }
              : trip
          )
        }));
      },

      deleteDay: (tripId, dayId) => {
        set((state) => {
          let nextCurrentDayId = state.currentDayId;
          const trips = state.trips.map((trip) => {
            if (trip.id !== tripId) return trip;
            const days = trip.days.filter((day) => day.id !== dayId);
            // Trip must keep at least one day. Caller should guard.
            if (days.length === 0) return trip;
            // If we removed the currently-viewed day, fall back to the first remaining one.
            if (state.currentDayId === dayId) {
              nextCurrentDayId = days[0].id;
            }
            // Recompute startDate / endDate from the remaining days so the
            // header range reflects the actual plan.
            const dates = days.map((d) => d.date).sort();
            return {
              ...trip,
              days,
              startDate: dates[0],
              endDate: dates[dates.length - 1],
              updatedAt: new Date().toISOString(),
            };
          });
          return { trips, currentDayId: nextCurrentDayId };
        });
      },

      setCurrentDay: (dayId) => {
        set({ currentDayId: dayId });
      },

      setFocusedActivity: (id) => {
        set({ focusedActivityId: id });
      },

      addActivity: (tripId, dayId, activityData) => {
        const id = uuidv4();
        const trip = get().trips.find((t) => t.id === tripId);
        const day = trip?.days.find((d) => d.id === dayId);
        const order = day?.activities.length || 0;
        
        const newActivity: Activity = {
          ...activityData,
          id,
          order
        };
        
        set((state) => ({
          trips: state.trips.map((trip) =>
            trip.id === tripId
              ? {
                  ...trip,
                  days: trip.days.map((day) =>
                    day.id === dayId
                      ? { ...day, activities: [...day.activities, newActivity] }
                      : day
                  ),
                  updatedAt: new Date().toISOString()
                }
              : trip
          )
        }));
        
        return id;
      },

      updateActivity: (tripId, dayId, activityId, updates) => {
        set((state) => ({
          trips: state.trips.map((trip) =>
            trip.id === tripId
              ? {
                  ...trip,
                  days: trip.days.map((day) =>
                    day.id === dayId
                      ? {
                          ...day,
                          activities: day.activities.map((activity) =>
                            activity.id === activityId
                              ? { ...activity, ...updates }
                              : activity
                          )
                        }
                      : day
                  ),
                  updatedAt: new Date().toISOString()
                }
              : trip
          )
        }));
      },

      deleteActivity: (tripId, dayId, activityId) => {
        set((state) => ({
          trips: state.trips.map((trip) =>
            trip.id === tripId
              ? {
                  ...trip,
                  days: trip.days.map((day) =>
                    day.id === dayId
                      ? {
                          ...day,
                          activities: day.activities
                            .filter((a) => a.id !== activityId)
                            .map((a, index) => ({ ...a, order: index }))
                        }
                      : day
                  ),
                  updatedAt: new Date().toISOString()
                }
              : trip
          )
        }));
      },

      reorderActivities: (tripId, dayId, activityIds) => {
        set((state) => ({
          trips: state.trips.map((trip) =>
            trip.id === tripId
              ? {
                  ...trip,
                  days: trip.days.map((day) =>
                    day.id === dayId
                      ? {
                          ...day,
                          activities: activityIds
                            .map((id) => day.activities.find((a) => a.id === id))
                            .filter(Boolean)
                            .map((a, index) => ({ ...a!, order: index }))
                        }
                      : day
                  ),
                  updatedAt: new Date().toISOString()
                }
              : trip
          )
        }));
      },

      addPlaceToActivity: (tripId, dayId, activityId, place) => {
        set((state) => ({
          trips: state.trips.map((trip) =>
            trip.id === tripId
              ? {
                  ...trip,
                  days: trip.days.map((day) =>
                    day.id === dayId
                      ? {
                          ...day,
                          activities: day.activities.map((activity) =>
                            activity.id === activityId
                              ? { ...activity, placeId: place.id, place }
                              : activity
                          )
                        }
                      : day
                  ),
                  updatedAt: new Date().toISOString()
                }
              : trip
          )
        }));
      },

      removePlaceFromActivity: (tripId, dayId, activityId) => {
        set((state) => ({
          trips: state.trips.map((trip) =>
            trip.id === tripId
              ? {
                  ...trip,
                  days: trip.days.map((day) =>
                    day.id === dayId
                      ? {
                          ...day,
                          activities: day.activities.map((activity) =>
                            activity.id === activityId
                              ? { ...activity, placeId: undefined, place: undefined }
                              : activity
                          )
                        }
                      : day
                  ),
                  updatedAt: new Date().toISOString()
                }
              : trip
          )
        }));
      },

      updateTripBudget: (tripId, budget) => {
        set((state) => ({
          trips: state.trips.map((trip) =>
            trip.id === tripId
              ? { ...trip, budget, updatedAt: new Date().toISOString() }
              : trip
          )
        }));
      },

      getTripTotalCost: (tripId) => {
        const trip = get().trips.find((t) => t.id === tripId);
        if (!trip) return 0;
        return trip.days.reduce((total, day) => {
          return total + day.activities.reduce((dayTotal, activity) => {
            return dayTotal + (activity.cost || 0);
          }, 0);
        }, 0);
      },

      getDayTotalCost: (tripId, dayId) => {
        const trip = get().trips.find((t) => t.id === tripId);
        const day = trip?.days.find((d) => d.id === dayId);
        if (!day) return 0;
        return day.activities.reduce((total, activity) => total + (activity.cost || 0), 0);
      }
    }),
    {
      name: 'tinerari-storage'
    }
  )
);