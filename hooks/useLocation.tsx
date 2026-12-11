"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { KORATLA_COORDS } from "@/lib/constants";

interface UserLocationState {
  lat: number;
  lng: number;
  area: string;
  isGps: boolean;
  loading: boolean;
  requestLocation: () => Promise<{ lat: number; lng: number; isGps: boolean }>;
  setManualArea: (area: string, lat?: number, lng?: number) => void;
}

const STORAGE_KEY = "earnit_location";

const LocationContext = createContext<UserLocationState | null>(null);

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const [lat, setLat] = useState<number>(KORATLA_COORDS.lat);
  const [lng, setLng] = useState<number>(KORATLA_COORDS.lng);
  const [area, setArea] = useState<string>(KORATLA_COORDS.area);
  const [isGps, setIsGps] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (typeof parsed.lat === "number" && typeof parsed.lng === "number") {
            setLat(parsed.lat);
            setLng(parsed.lng);
            setArea(parsed.area || KORATLA_COORDS.area);
            setIsGps(Boolean(parsed.isGps));
            return;
          }
        }
      } catch {
        // Ignore parse errors
      }

      // Attempt passive geolocation check if browser supports permissions API
      if (typeof navigator !== "undefined" && navigator.permissions) {
        navigator.permissions
          .query({ name: "geolocation" })
          .then((result) => {
            if (result.state === "granted") {
              navigator.geolocation.getCurrentPosition(
                (pos) => {
                  setLat(pos.coords.latitude);
                  setLng(pos.coords.longitude);
                  setIsGps(true);
                  setArea("Near Koratla (GPS)");
                },
                () => {
                  // Keep Koratla fallback
                },
                { timeout: 5000 }
              );
            }
          })
          .catch(() => {});
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const persist = (nextLat: number, nextLng: number, nextArea: string, gps: boolean) => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ lat: nextLat, lng: nextLng, area: nextArea, isGps: gps })
      );
    } catch {
      // Ignore
    }
  };

  const requestLocation = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLat(KORATLA_COORDS.lat);
      setLng(KORATLA_COORDS.lng);
      setArea(KORATLA_COORDS.area);
      setIsGps(false);
      return { lat: KORATLA_COORDS.lat, lng: KORATLA_COORDS.lng, isGps: false };
    }

    setLoading(true);
    return new Promise<{ lat: number; lng: number; isGps: boolean }>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const nextLat = Number(position.coords.latitude.toFixed(5));
          const nextLng = Number(position.coords.longitude.toFixed(5));
          setLat(nextLat);
          setLng(nextLng);
          setArea("Current GPS");
          setIsGps(true);
          setLoading(false);
          persist(nextLat, nextLng, "Current GPS", true);
          resolve({ lat: nextLat, lng: nextLng, isGps: true });
        },
        () => {
          // Fallback cleanly to Koratla coordinates when denied or unavailable
          setLat(KORATLA_COORDS.lat);
          setLng(KORATLA_COORDS.lng);
          setArea(KORATLA_COORDS.area);
          setIsGps(false);
          setLoading(false);
          persist(KORATLA_COORDS.lat, KORATLA_COORDS.lng, KORATLA_COORDS.area, false);
          resolve({
            lat: KORATLA_COORDS.lat,
            lng: KORATLA_COORDS.lng,
            isGps: false,
          });
        },
        { enableHighAccuracy: false, timeout: 6000 }
      );
    });
  }, []);

  const setManualArea = useCallback(
    (nextArea: string, nextLat?: number, nextLng?: number) => {
      const resolvedLat = nextLat ?? KORATLA_COORDS.lat;
      const resolvedLng = nextLng ?? KORATLA_COORDS.lng;
      setArea(nextArea);
      setLat(resolvedLat);
      setLng(resolvedLng);
      setIsGps(false);
      persist(resolvedLat, resolvedLng, nextArea, false);
    },
    []
  );

  return (
    <LocationContext.Provider
      value={{
        lat,
        lng,
        area,
        isGps,
        loading,
        requestLocation,
        setManualArea,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}

export function useLocation() {
  const ctx = useContext(LocationContext);
  if (!ctx) {
    throw new Error("useLocation must be used within LocationProvider");
  }
  return ctx;
}
