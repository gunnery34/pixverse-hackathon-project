import { geocodeIndonesia } from "@/lib/geocode";

type OverpassElement = {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

type NominatimArea = {
  boundingbox?: [string, string, string, string]; // [south, north, west, east]
};

const JAKARTA_ALIAS: Record<string, string> = {
  jakbar: "Jakarta Barat",
  jaksel: "Jakarta Selatan",
  jaktim: "Jakarta Timur",
  jakut: "Jakarta Utara",
  jakpus: "Jakarta Pusat",
};

export function normalizePromptLocation(prompt: string) {
  const lower = prompt.toLowerCase();
  for (const [k, v] of Object.entries(JAKARTA_ALIAS)) {
    if (lower.includes(k)) return v;
  }

  const m = lower.match(/\bdi\s+([a-z0-9\s]+)$/i);
  if (m?.[1]) return m[1].trim();
  return null;
}

export function extractKeyword(prompt: string) {
  const p = prompt.toLowerCase();
  const candidates = [
    "ramen",
    "bakso",
    "sate",
    "soto",
    "mie",
    "mie ayam",
    "nasi goreng",
    "seafood",
    "kopi",
    "coffee",
    "pizza",
    "burger",
    "ayam",
  ];
  for (const k of candidates) {
    if (p.includes(k)) return k;
  }
  return null;
}

async function geocodeAreaBbox(location: string) {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "1");
  url.searchParams.set("countrycodes", "id");
  url.searchParams.set("q", location);

  const res = await fetch(url.toString(), {
    headers: { "User-Agent": "RasaMap/1.0 (demo; contact: dev@local)" },
    cache: "no-store",
  });
  if (!res.ok) return null;

  const data = (await res.json()) as NominatimArea[];
  const bbox = data[0]?.boundingbox;
  if (!bbox) return null;

  const south = Number(bbox[0]);
  const north = Number(bbox[1]);
  const west = Number(bbox[2]);
  const east = Number(bbox[3]);
  if (![south, north, west, east].every(Number.isFinite)) return null;

  return { south, north, west, east };
}

export async function osmFallbackSearchPlaces(prompt: string) {
  const location = normalizePromptLocation(prompt) ?? "Indonesia";
  const keyword = extractKeyword(prompt);

  const bbox = await geocodeAreaBbox(location);
  if (!bbox) return [];

  // Overpass expects: south,west,north,east
  const bboxStr = `${bbox.south},${bbox.west},${bbox.north},${bbox.east}`;

  const filters = [`["amenity"~"restaurant|fast_food|cafe"]`];
  if (keyword) {
    // Try cuisine first, fallback to name match
    filters.push(`["cuisine"~"${keyword}",i]`);
  }

  const q = `
[out:json][timeout:25];
(
  node${filters.join("")}(${bboxStr});
  way${filters.join("")}(${bboxStr});
  relation${filters.join("")}(${bboxStr});
);
out center 80;
`;

  const res = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: {
      "Content-Type": "text/plain;charset=UTF-8",
      "User-Agent": "RasaMap/1.0 (demo; contact: dev@local)",
    },
    body: q,
    cache: "no-store",
  });
  if (!res.ok) return [];

  const json = (await res.json()) as { elements?: OverpassElement[] };
  const els = json.elements ?? [];

  const uniq = new Map<string, OverpassElement>();
  for (const el of els) {
    const name = el.tags?.name?.trim();
    if (!name) continue;
    if (!uniq.has(name)) uniq.set(name, el);
  }

  const results: {
    name: string;
    address: string | null;
    city: string | null;
    province: string | null;
    lat: number;
    lng: number;
    rating: number | null;
    sourceUrl: string | null;
  }[] = [];

  for (const [name, el] of uniq.entries()) {
    if (results.length >= 15) break;
    const lat = el.lat ?? el.center?.lat;
    const lng = el.lon ?? el.center?.lon;
    if (!lat || !lng) continue;

    const tags = el.tags ?? {};
    const addr = [
      tags["addr:street"],
      tags["addr:housenumber"],
      tags["addr:suburb"],
      tags["addr:city"],
      tags["addr:state"],
    ]
      .filter(Boolean)
      .join(" ");

    // If possible, enrich city/province by geocoding the place itself (cheap: 1 result)
    const geo = await geocodeIndonesia(`${name}, ${location}`);
    // eslint-disable-next-line no-await-in-loop
    await new Promise((r) => setTimeout(r, 350));

    results.push({
      name,
      address: addr || geo?.addressLabel || null,
      city: geo?.city ?? null,
      province: geo?.province ?? null,
      lat: geo?.lat ?? lat,
      lng: geo?.lng ?? lng,
      rating: null,
      sourceUrl: geo?.sourceUrl ?? null,
    });
  }

  return results;
}

