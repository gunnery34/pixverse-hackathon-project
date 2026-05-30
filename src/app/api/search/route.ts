import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { geminiSearchPlaces } from "@/lib/gemini";
import { geocodeIndonesia } from "@/lib/geocode";
import { osmFallbackSearchPlaces } from "@/lib/osm";

const BodySchema = z.object({
  prompt: z.string().min(1).max(400),
});

export async function POST(req: Request) {
  try {
    const body = BodySchema.parse(await req.json());

    let candidates: Awaited<ReturnType<typeof geminiSearchPlaces>> | null = null;
    let warning: string | null = null;

    try {
      candidates = await geminiSearchPlaces(body.prompt);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      // fallback kalau Gemini quota/model error
      if (msg.includes("429") || msg.toLowerCase().includes("quota") || msg.includes("not found")) {
        warning =
          "Gemini lagi tidak tersedia (quota/model). Sementara pakai fallback OpenStreetMap, hasil bisa kurang presisi.";
      } else {
        throw e;
      }
    }

    const query = await prisma.searchQuery.create({
      data: { prompt: body.prompt },
      select: { id: true },
    });

    const places = [];
    let rank = 1;
    if (candidates) {
      for (let i = 0; i < candidates.length; i++) {
        if (places.length >= 15) break;
        const c = candidates[i]!;

        const q = [c.name, c.city, c.province, "Indonesia"].filter(Boolean).join(", ");
        const geo = await geocodeIndonesia(q);

        // Respect Nominatim basic rate-limit (simple & safe)
        // eslint-disable-next-line no-await-in-loop
        await new Promise((r) => setTimeout(r, 350));

        if (!geo) continue;

        const place = await prisma.place.create({
          data: {
            name: c.name,
            // prefer data dari geocoder karena biasanya lebih konsisten
            address: c.address ?? geo.addressLabel ?? null,
            city: c.city ?? geo.city ?? null,
            province: c.province ?? geo.province ?? null,
            lat: geo.lat,
            lng: geo.lng,
            rating: c.rating ?? null,
            sourceUrl: c.sourceUrl ?? geo.sourceUrl ?? null,
            results: {
              create: {
                searchQueryId: query.id,
                rank,
              },
            },
          },
          select: {
            id: true,
            name: true,
            address: true,
            city: true,
            province: true,
            lat: true,
            lng: true,
            rating: true,
            sourceUrl: true,
          },
        });
        places.push(place);
        rank += 1;
      }
    } else {
      const fallback = await osmFallbackSearchPlaces(body.prompt);
      for (const f of fallback) {
        const place = await prisma.place.create({
          data: {
            name: f.name,
            address: f.address,
            city: f.city,
            province: f.province,
            lat: f.lat,
            lng: f.lng,
            rating: f.rating,
            sourceUrl: f.sourceUrl,
            results: {
              create: {
                searchQueryId: query.id,
                rank,
              },
            },
          },
          select: {
            id: true,
            name: true,
            address: true,
            city: true,
            province: true,
            lat: true,
            lng: true,
            rating: true,
            sourceUrl: true,
          },
        });
        places.push(place);
        rank += 1;
      }
    }

    return NextResponse.json({ places, warning });
  } catch (err) {
    const message =
      err instanceof z.ZodError
        ? "Input tidak valid"
        : err instanceof Error
          ? err.message
          : "Terjadi error yang tidak diketahui";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
