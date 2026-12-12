"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { formatRs } from "@/lib/format";
import type { PropertyListing } from "@/types/database";

interface PropertyMapViewProps {
  properties: PropertyListing[];
}

export function PropertyMapView({ properties }: PropertyMapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const groupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const first = properties[0];
    const center: [number, number] = first
      ? [first.lat, first.lng]
      : [17.4326, 78.4071];

    const map = L.map(containerRef.current, {
      center,
      zoom: 8,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;
    groupRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
      groupRef.current = null;
    };
  }, [properties]);

  useEffect(() => {
    const map = mapRef.current;
    const group = groupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const bounds: [number, number][] = [];

    for (const prop of properties) {
      bounds.push([prop.lat, prop.lng]);
      const isVerified = prop.verification_status === "approved";

      const icon = L.divIcon({
        className: "earnit-price-marker",
        html: `<div style="background:#8B1E3F;color:#FFFFFF;padding:4px 9px;border-radius:9999px;font-weight:700;font-size:11px;white-space:nowrap;border:2px solid ${
          isVerified ? "#F48FB1" : "#FFFFFF"
        };box-shadow:0 4px 10px rgba(139,30,63,0.28);">${formatRs(prop.price)}</div>`,
        iconSize: [86, 26],
        iconAnchor: [43, 13],
      });

      const popup = `
        <div style="min-width:185px;font-family:Poppins,sans-serif;">
          <div style="font-weight:700;font-size:12px;color:#2B2B2B;margin-bottom:2px;">${prop.title.replace(
            /</g,
            "&lt;"
          )}</div>
          <div style="font-size:11px;color:#5C5558;margin-bottom:4px;">${prop.subcategory} · ${prop.location}</div>
          <div style="font-size:12px;font-weight:700;color:#8B1E3F;margin-bottom:6px;">${formatRs(
            prop.price
          )}/${prop.price_unit.replace("_", " ")}</div>
          <a href="/properties/${prop.id}" style="display:inline-block;background:#8B1E3F;color:#fff;padding:5px 10px;border-radius:10px;font-size:11px;font-weight:600;text-decoration:none;">Open Details →</a>
        </div>
      `;

      L.marker([prop.lat, prop.lng], { icon }).bindPopup(popup).addTo(group);
    }

    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 13 });
    }
  }, [properties]);

  return (
    <div className="overflow-hidden rounded-2xl border border-[#F48FB1]/40 bg-white shadow-sm">
      <div
        ref={containerRef}
        className="h-[400px] w-full sm:h-[480px]"
        aria-label="Properties and Spaces map"
      />
      <div className="border-t border-[#FFE6EE] bg-[#FFF8FA] px-4 py-2 text-xs text-[#5C5558]">
        Deep Berry markers show verified &amp; active properties across Telangana
      </div>
    </div>
  );
}
