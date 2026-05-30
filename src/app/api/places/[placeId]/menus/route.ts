import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { geminiGenerateMenus } from "@/lib/gemini";
import {
  PixverseInsufficientBalanceError,
  PixverseInvalidApiKeyError,
  pixserveGenerateFoodImage,
} from "@/lib/pixserve";

const ParamsSchema = z.object({
  placeId: z.string().min(1),
});

type MenuDto = {
  id: string;
  name: string;
  description: string | null;
  rating: number;
  imageUrl: string | null;
};

function isPlaceholderUrl(url: string | null) {
  if (!url) return true;
  return url.includes("placehold.co");
}

function normalizeMenus(raw: Array<{ id: string; name: string; description: string | null; rating: number; imageUrl: string | null }>): MenuDto[] {
  return raw.map((m) => ({
    ...m,
    imageUrl: isPlaceholderUrl(m.imageUrl) ? null : m.imageUrl,
  }));
}

async function getMenus(placeId: string): Promise<MenuDto[]> {
  const raw = await prisma.menuItem.findMany({
    where: { placeId },
    orderBy: [{ rating: "desc" }, { createdAt: "desc" }],
    take: 10,
    select: { id: true, name: true, description: true, rating: true, imageUrl: true },
  });
  return normalizeMenus(raw);
}

async function syncGenerateSomePreviews(args: {
  menus: MenuDto[];
  maxWaitMs: number;
  limit: number;
  concurrency: number;
}): Promise<{ warning: string | null }> {
  const deadline = Date.now() + Math.max(0, args.maxWaitMs);
  const targets = args.menus.filter((m) => !m.imageUrl).slice(0, Math.max(0, args.limit));
  if (targets.length === 0) return { warning: null };

  let warning: string | null = null;
  let i = 0;

  const running = new Set<Promise<void>>();

  const startOne = (m: MenuDto) => {
    const p = (async () => {
      const remaining = deadline - Date.now();
      if (remaining <= 0) return;
      try {
        const img = await pixserveGenerateFoodImage({
          title: m.name,
          prompt: null,
          timeoutMs: remaining,
        });
        await prisma.menuItem.update({
          where: { id: m.id },
          data: { imageUrl: img.imageUrl },
        });
      } catch (e) {
        if (e instanceof PixverseInsufficientBalanceError || e instanceof PixverseInvalidApiKeyError) {
          warning = e.message;
        }
        // ignore error lain (mis. status:8) supaya lanjut menu lain
      }
    })().finally(() => {
      running.delete(p);
    });

    running.add(p);
  };

  // pool
  while ((i < targets.length || running.size > 0) && Date.now() < deadline) {
    while (i < targets.length && running.size < Math.max(1, args.concurrency) && Date.now() < deadline) {
      startOne(targets[i]!);
      i += 1;
    }
    if (running.size === 0) break;
    const waitMs = Math.max(1, Math.min(750, deadline - Date.now()));
    // eslint-disable-next-line no-await-in-loop
    await Promise.race([
      ...Array.from(running),
      new Promise<void>((r) => setTimeout(r, waitMs)),
    ]);

    if (warning) break;
  }

  return { warning };
}

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ placeId: string }> },
) {
  try {
    const params = ParamsSchema.parse(await ctx.params);

    const place = await prisma.place.findUnique({
      where: { id: params.placeId },
      select: {
        id: true,
        name: true,
        address: true,
        city: true,
        province: true,
        rating: true,
        sourceUrl: true,
      },
    });
    if (!place) {
      return NextResponse.json({ error: "Place tidak ditemukan" }, { status: 404 });
    }

    // selalu tarik dari DB dulu
    let existing = await getMenus(place.id);

    // HYBRID: kalau sudah ada menu tapi ada preview yang kosong,
    // kita coba generate beberapa preview dulu (block sebentar) supaya pas skeleton hilang gambar sudah muncul.
    const maxWaitMs = Number(process.env.PIXVERSE_SYNC_PREVIEW_MAX_WAIT_MS || 20000);
    const limit = Number(process.env.PIXVERSE_SYNC_PREVIEW_LIMIT || 6);
    const concurrency = Number(process.env.PIXVERSE_SYNC_PREVIEW_CONCURRENCY || 2);

    let warning: string | null = null;
    if (existing.length > 0) {
      const res = await syncGenerateSomePreviews({ menus: existing, maxWaitMs, limit, concurrency });
      warning = res.warning;
      existing = await getMenus(place.id);
      return NextResponse.json({ place, menus: existing, warning });
    }
    let candidates;
    try {
      candidates = await geminiGenerateMenus({
        placeName: place.name,
        placeAddress: place.address,
        city: place.city,
        province: place.province,
      });
    } catch (e) {
      // fallback kalau Gemini tidak bisa dipakai (quota)
      const msg = e instanceof Error ? e.message : String(e);
      if (msg.includes("429") || msg.toLowerCase().includes("quota")) {
        const placeholder = [
          { name: "Menu andalan #1", description: "Aktifkan Gemini quota untuk detail menu asli.", rating: 4.5, imagePrompt: null },
          { name: "Menu andalan #2", description: "Aktifkan Gemini quota untuk detail menu asli.", rating: 4.4, imagePrompt: null },
          { name: "Menu andalan #3", description: "Aktifkan Gemini quota untuk detail menu asli.", rating: 4.3, imagePrompt: null },
        ];
        candidates = placeholder;
      } else {
        throw e;
      }
    }

    // create menu dulu (image null), lalu coba generate beberapa preview secara sync (hybrid)
    const created: MenuDto[] = [];

    for (const c of candidates) {
      // Upsert berdasar (placeId, name) supaya menu yang sama gak dobel
      const existingMenu = await prisma.menuItem.findUnique({
        where: {
          placeId_name: {
            placeId: place.id,
            name: c.name,
          },
        },
        select: {
          id: true,
          name: true,
          description: true,
          rating: true,
          imageUrl: true,
        },
      });

      if (existingMenu?.imageUrl && !isPlaceholderUrl(existingMenu.imageUrl)) {
        created.push({ ...existingMenu, imageUrl: isPlaceholderUrl(existingMenu.imageUrl) ? null : existingMenu.imageUrl });
        continue;
      }

      const upserted = await prisma.menuItem.upsert({
        where: {
          placeId_name: {
            placeId: place.id,
            name: c.name,
          },
        },
        create: {
          placeId: place.id,
          name: c.name,
          description: c.description ?? null,
          rating: c.rating,
          imageUrl: null,
        },
        update: {
          description: c.description ?? null,
          rating: c.rating,
          // jangan overwrite imageUrl existing kalau ada
        },
        select: {
          id: true,
          name: true,
          description: true,
          rating: true,
          imageUrl: true,
        },
      });

      created.push({ ...upserted, imageUrl: isPlaceholderUrl(upserted.imageUrl) ? null : upserted.imageUrl });
      if (created.length >= 10) break;
    }

    const res = await syncGenerateSomePreviews({ menus: created, maxWaitMs, limit, concurrency });
    warning = res.warning;
    const finalMenus = await getMenus(place.id);
    return NextResponse.json({ place, menus: finalMenus, warning });
  } catch (err) {
    const message =
      err instanceof z.ZodError
        ? "Request tidak valid"
        : err instanceof Error
          ? err.message
          : "Terjadi error yang tidak diketahui";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
