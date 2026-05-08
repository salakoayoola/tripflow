import { useEffect, useState } from "react";
import { getUnsplashPhoto } from "@/app/lib/unsplash";

export function usePlacePhoto(query: string | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!query) {
      setUrl(null);
      return;
    }
    let cancelled = false;
    getUnsplashPhoto(query).then((u) => {
      if (!cancelled) setUrl(u);
    });
    return () => {
      cancelled = true;
    };
  }, [query]);

  return url;
}
