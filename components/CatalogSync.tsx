"use client";

import { useEffect } from "react";
import { applyRemoteCatalog } from "@/lib/catalog-sync";
import type { Skill } from "@/lib/types";

const CACHE_KEY = "pf-catalog-cache-v1";
const CACHE_TTL_MS = 5 * 60_000;

/** Fetches admin-edited catalog overrides once per session with a 5-minute sessionStorage cache. */
export function CatalogSync() {
  useEffect(() => {
    let cancelled = false;
    try {
      const raw = sessionStorage.getItem(CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { at?: number; skills?: Skill[] };
        if (typeof parsed.at === "number" && Date.now() - parsed.at < CACHE_TTL_MS && Array.isArray(parsed.skills)) {
          applyRemoteCatalog(parsed.skills);
          return;
        }
      }
    } catch {
      // Ignore storage errors.
    }

    (async () => {
      try {
        const res = await fetch("/api/catalog");
        if (!res.ok || cancelled) return;
        const body = (await res.json()) as { skills?: Skill[] };
        if (!cancelled && Array.isArray(body.skills)) {
          applyRemoteCatalog(body.skills);
          try {
            sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), skills: body.skills }));
          } catch {
            // Ignore quota errors.
          }
        }
      } catch {
        // Offline: fall back to bundled SKILLS.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}
