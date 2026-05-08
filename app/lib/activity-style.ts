import { ActivityType } from "../types";

export interface ActivityStyle {
  /** Raw HSL triplet — use via `hsl(${hsl})` or `hsl(${hsl} / 0.1)`. Tuned for the warm UI. */
  hsl: string;
  /** Full hex — for Leaflet DivIcon HTML and other contexts that need a self-contained color. */
  hex: string;
  /** Emoji shown in cards, popups, and search results. */
  icon: string;
}

export const ACTIVITY_STYLE: Record<ActivityType, ActivityStyle> = {
  [ActivityType.SIGHTSEEING]:   { hsl: "265 60% 62%", hex: "#8B5CF6", icon: "🏛️" },
  [ActivityType.FOOD]:          { hsl: "36 90% 55%",  hex: "#F59E0B", icon: "🍽️" },
  [ActivityType.TRANSPORT]:     { hsl: "215 70% 55%", hex: "#3B82F6", icon: "🚗" },
  [ActivityType.ACCOMMODATION]: { hsl: "160 55% 45%", hex: "#10B981", icon: "🏨" },
  [ActivityType.SHOPPING]:      { hsl: "335 65% 58%", hex: "#EC4899", icon: "🛍️" },
  [ActivityType.ACTIVITY]:      { hsl: "145 55% 45%", hex: "#22C55E", icon: "🎯" },
  [ActivityType.CUSTOM]:        { hsl: "30 10% 55%",  hex: "#78716C", icon: "📝" },
};

export function getActivityStyle(type: string): ActivityStyle {
  return ACTIVITY_STYLE[type as ActivityType] ?? ACTIVITY_STYLE[ActivityType.CUSTOM];
}
