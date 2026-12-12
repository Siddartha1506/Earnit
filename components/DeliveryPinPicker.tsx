"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface DeliveryPinPickerProps {
  pickupLat: number;
  pickupLng: number;
  pinLat: number;
  pinLng: number;
  onSelectPin: (lat: number, lng: number) => void;
}

export function DeliveryPinPicker({
  pickupLat,
  pickupLng,
  pinLat,
  pinLng,
  onSelectPin,
}: DeliveryPinPickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const pinMarkerRef = useRef<L.CircleMarker | null>(null);
  const lineRef = useRef<L.Polyline | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [pinLat, pinLng],
      zoom: 14,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    // Pickup marker
    L.circleMarker([pickupLat, pickupLng], {
      radius: 7,
      color: "#FFFFFF",
      weight: 2.5,
      fillColor: "#F48FB1",
      fillOpacity: 1,
    })
      .bindPopup("Pickup (Owner location)")
      .addTo(map);

    // Drop-off pin marker
    const dropMarker = L.circleMarker([pinLat, pinLng], {
      radius: 9,
      color: "#FFFFFF",
      weight: 3,
      fillColor: "#8B1E3F",
      fillOpacity: 1,
    })
      .bindPopup("Delivery Drop-off Pin")
      .addTo(map);

    const line = L.polyline(
      [
        [pickupLat, pickupLng],
        [pinLat, pinLng],
      ],
      { color: "#8B1E3F", weight: 2.5, dashArray: "6 6" }
    ).addTo(map);

    map.on("click", (e: L.LeafletMouseEvent) => {
      const nextLat = Number(e.latlng.lat.toFixed(5));
      const nextLng = Number(e.latlng.lng.toFixed(5));
      onSelectPin(nextLat, nextLng);
    });

    mapRef.current = map;
    pinMarkerRef.current = dropMarker;
    lineRef.current = line;

    return () => {
      map.remove();
      mapRef.current = null;
      pinMarkerRef.current = null;
      lineRef.current = null;
    };
  }, [onSelectPin, pickupLat, pickupLng, pinLat, pinLng]);

  useEffect(() => {
    if (pinMarkerRef.current) {
      pinMarkerRef.current.setLatLng([pinLat, pinLng]);
    }
    if (lineRef.current) {
      lineRef.current.setLatLngs([
        [pickupLat, pickupLng],
        [pinLat, pinLng],
      ]);
    }
    if (mapRef.current) {
      mapRef.current.panTo([pinLat, pinLng], { animate: true });
    }
  }, [pickupLat, pickupLng, pinLat, pinLng]);

  return (
    <div className="overflow-hidden rounded-2xl border border-[#F48FB1]/40 bg-white">
      <div
        ref={containerRef}
        className="h-52 w-full"
        aria-label="Select delivery drop-off location pin"
      />
      <div className="flex items-center justify-between border-t border-[#FFE6EE] bg-[#FFF8FA] px-3 py-1.5 text-[11px] text-[#5C5558]">
        <span>Tap anywhere on the map to move your drop-off pin</span>
        <span className="font-mono text-[10px]">
          {pinLat.toFixed(4)}, {pinLng.toFixed(4)}
        </span>
      </div>
    </div>
  );
}
