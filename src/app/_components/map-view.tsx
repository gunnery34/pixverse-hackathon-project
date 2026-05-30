"use client";

import "leaflet/dist/leaflet.css";

import { useEffect, useMemo } from "react";
import { MapContainer, Marker, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import type { PlaceListItem } from "./one-page-search";

type Props = {
  places: PlaceListItem[];
  selectedPlace: PlaceListItem | null;
  onMarkerClick: (placeId: string) => void;
};

// Fix default marker icons on Next.js bundlers.
const DEFAULT_ICON_URL = "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png";
const DEFAULT_ICON_RETINA_URL =
  "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png";
const DEFAULT_SHADOW_URL = "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png";

L.Icon.Default.mergeOptions({
  iconRetinaUrl: DEFAULT_ICON_RETINA_URL,
  iconUrl: DEFAULT_ICON_URL,
  shadowUrl: DEFAULT_SHADOW_URL,
});

function FitOrFly({
  places,
  selected,
}: {
  places: PlaceListItem[];
  selected: PlaceListItem | null;
}) {
  const map = useMap();

  useEffect(() => {
    // Penting kalau map dirender di dalam modal: Leaflet butuh invalidateSize.
    // Delay kecil supaya layout dialog sudah settle.
    const t = setTimeout(() => {
      try {
        map.invalidateSize();
      } catch {
        // ignore
      }
    }, 50);

    if (selected) {
      map.flyTo([selected.lat, selected.lng], 15, { duration: 0.6 });
      return () => clearTimeout(t);
    }
    if (places.length === 0) return;
    const bounds = L.latLngBounds(places.map((p) => [p.lat, p.lng]));
    map.fitBounds(bounds, { padding: [24, 24] });
    return () => clearTimeout(t);
  }, [map, places, selected]);

  return null;
}

export default function MapView({ places, selectedPlace, onMarkerClick }: Props) {
  const center = useMemo<[number, number]>(() => {
    // Default: Monas area
    return [-6.1754, 106.8272];
  }, []);

  return (
    <MapContainer center={center} zoom={12} scrollWheelZoom style={{ height: "100%", width: "100%" }}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <FitOrFly places={places} selected={selectedPlace} />

      {places.map((p) => (
        <Marker
          key={p.id}
          position={[p.lat, p.lng]}
          eventHandlers={{
            click: () => onMarkerClick(p.id),
          }}
        />
      ))}
    </MapContainer>
  );
}
