"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { formatRs } from "@/lib/format";
import type { EnrichedListing } from "@/types/database";

interface MapViewProps {
  listings: EnrichedListing[];
  centerLat: number;
  centerLng: number;
  selectedId?: string;
}

export function MapView({
  listings,
  centerLat,
  centerLng,
  selectedId,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [centerLat, centerLng],
      zoom: 13,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;
    layerGroupRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, [centerLat, centerLng]);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    map.setView([centerLat, centerLng], map.getZoom(), { animate: true });

    // User location marker
    L.circleMarker([centerLat, centerLng], {
      radius: 8,
      color: "#FFFFFF",
      weight: 3,
      fillColor: "#FFB300",
      fillOpacity: 1,
    })
      .bindPopup("<strong>You are here</strong><br/>Koratla local area")
      .addTo(group);

    for (const item of listings) {
      const lat = item.lat ?? centerLat + (Math.random() - 0.5) * 0.015;
      const lng = item.lng ?? centerLng + (Math.random() - 0.5) * 0.015;
      const isSelected = item.id === selectedId;

      const icon = L.divIcon({
        className: "earnit-price-marker",
        html: `<div style="background:${
          isSelected ? "#FFB300" : "#0F9D58"
        };color:${
          isSelected ? "#1F2937" : "#FFFFFF"
        };padding:4px 9px;border-radius:9999px;font-weight:700;font-size:12px;white-space:nowrap;border:2px solid #fff;box-shadow:0 4px 10px rgba(0,0,0,0.22);display:inline-flex;align-items:center;gap:3px;">${formatRs(
          item.price_per_day
        )}</div>`,
        iconSize: [72, 28],
        iconAnchor: [36, 14],
      });

      const popupHtml = `
        <div style="min-width:175px;font-family:Poppins,sans-serif;">
          <div style="font-weight:600;font-size:13px;color:#1F2937;margin-bottom:2px;">${item.title.replace(
            /</g,
            "&lt;"
          )}</div>
          <div style="font-size:12px;color:#0F9D58;font-weight:700;margin-bottom:6px;">
            ${formatRs(item.price_per_day)}/day
            ${
              item.price_with_owner
                ? `<span style="color:#9A6700;font-weight:600;"> · +Owner ${formatRs(
                    item.price_with_owner
                  )}</span>`
                : ""
            }
          </div>
          <a href="/listings/${
            item.id
          }" style="display:inline-block;background:#0F9D58;color:#fff;padding:5px 10px;border-radius:10px;font-size:11px;font-weight:600;text-decoration:none;">View Listing →</a>
        </div>
      `;

      L.marker([lat, lng], { icon }).bindPopup(popupHtml).addTo(group);
    }
  }, [centerLat, centerLng, listings, selectedId]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
      <div
        ref={containerRef}
        className="h-[380px] w-full sm:h-[460px]"
        aria-label="Map of nearby EarnIt listings"
      />
      <div className="flex items-center justify-between border-t border-gray-100 bg-white px-4 py-2 text-xs text-[#6B7280]">
        <span>Tap any green price pill to preview</span>
        <Link href="/add" className="font-semibold text-[#0F9D58] hover:underline">
          + List yours nearby
        </Link>
      </div>
    </div>
  );
}
