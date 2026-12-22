"use client";

import { useEffect } from "react";
import { track } from "@/lib/telemetry";

/** One `theme.view` per mount of Home's theme section. Aggregates only, on the console's Analytics page. */
export function ThemeViewBeacon({ slug }: { slug: string }) {
  useEffect(() => {
    track("theme.view", { entityType: "theme", entityId: slug });
  }, [slug]);
  return null;
}
