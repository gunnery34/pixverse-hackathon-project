type NominatimResult = {
  lat: string;
  lon: string;
  display_name: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    municipality?: string;
    state?: string;
    region?: string;
  };
};

export async function geocodeIndonesia(query: string): Promise<{
  lat: number;
  lng: number;
  addressLabel: string;
  city: string | null;
  province: string | null;
  sourceUrl: string;
} | null> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "1");
  url.searchParams.set("countrycodes", "id");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("q", query);

  const res = await fetch(url.toString(), {
    headers: {
      // Nominatim minta User-Agent yang jelas
      "User-Agent": "RasaMap/1.0 (demo; contact: dev@local)",
    },
    // cache = no-store biar hasil prompt selalu fresh saat dev
    cache: "no-store",
  });
  if (!res.ok) return null;

  const data = (await res.json()) as NominatimResult[];
  const item = data[0];
  if (!item?.lat || !item?.lon) return null;

  const lat = Number(item.lat);
  const lng = Number(item.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const addr = item.address ?? {};
  const city = addr.city ?? addr.town ?? addr.village ?? addr.municipality ?? null;
  const province = addr.state ?? addr.region ?? null;
  const sourceUrl = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=18/${lat}/${lng}`;

  return {
    lat,
    lng,
    addressLabel: item.display_name,
    city,
    province,
    sourceUrl,
  };
}

