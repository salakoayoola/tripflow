"use client";

import { useState, useCallback } from "react";
import { Input } from "@/app/components/ui/input";
import { Button } from "@/app/components/ui/button";
import { searchPlaces, nominatimToPlace } from "@/app/lib/nominatim";
import { NominatimResult, Place } from "@/app/types";
import { Search, MapPin, Loader2 } from "lucide-react";
import { ScrollArea } from "@/app/components/ui/scroll-area";

interface PlaceSearchProps {
  onPlaceSelect: (place: Place) => void;
}

export function PlaceSearch({ onPlaceSelect }: PlaceSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<NominatimResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);

  const handleSearch = useCallback(async () => {
    if (!query.trim()) return;

    setLoading(true);
    try {
      const data = await searchPlaces(query);
      setResults(data);
      setShowResults(true);
    } catch (error) {
      console.error("Search error:", error);
    } finally {
      setLoading(false);
    }
  }, [query]);

  const handleSelect = (result: NominatimResult) => {
    const place = nominatimToPlace(result);
    onPlaceSelect(place);
    setShowResults(false);
    setQuery("");
    setResults([]);
  };

  return (
    <div className="relative">
      <div className="flex gap-2">
        <Input
          placeholder="Search for a place..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
        />
        <Button onClick={handleSearch} disabled={loading} size="icon">
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Search className="h-4 w-4" />
          )}
        </Button>
      </div>

      {showResults && results.length > 0 && (
        <div className="absolute z-50 mt-1 w-full rounded-md border border-stone-200 bg-white shadow-lg">
          <ScrollArea className="max-h-60">
            <div className="p-1">
              {results.map((result) => (
                <button
                  key={result.place_id}
                  onClick={() => handleSelect(result)}
                  className="flex w-full items-start gap-2 rounded-sm px-2 py-2 text-left text-sm hover:bg-stone-100"
                >
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-stone-400" />
                  <div>
                    <p className="font-medium">{result.display_name.split(",")[0]}</p>
                    <p className="text-xs text-stone-500 line-clamp-1">
                      {result.display_name}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </ScrollArea>
        </div>
      )}

      {showResults && results.length === 0 && !loading && (
        <div className="absolute z-50 mt-1 w-full rounded-md border border-stone-200 bg-white p-4 text-center text-sm text-stone-500 shadow-lg">
          No places found
        </div>
      )}
    </div>
  );
}
