import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import {
  PixverseCliNotAvailableError,
  PixverseInsufficientBalanceError,
  PixverseInvalidApiKeyError,
  pixserveGenerateFoodImage,
} from "@/lib/pixserve";

const ParamsSchema = z.object({
  menuItemId: z.string().min(1),
});

function isPlaceholderUrl(url: string | null) {
  if (!url) return true;
  return url.includes("placehold.co");
}

export async function POST(
  _req: Request,
  ctx: { params: Promise<{ menuItemId: string }> },
) {
  try {
    const params = ParamsSchema.parse(await ctx.params);

    const menu = await prisma.menuItem.findUnique({
      where: { id: params.menuItemId },
      select: { id: true, name: true, description: true, rating: true, imageUrl: true },
    });
    if (!menu) return NextResponse.json({ error: "Menu tidak ditemukan" }, { status: 404 });

    if (menu.imageUrl && !isPlaceholderUrl(menu.imageUrl)) {
      return NextResponse.json({ menu });
    }

    let warning: string | null = null;
    let imageUrl: string | null = null;

    try {
      const img = await pixserveGenerateFoodImage({ title: menu.name, prompt: null });
      imageUrl = img.imageUrl;
    } catch (e) {
      if (
        e instanceof PixverseInsufficientBalanceError ||
        e instanceof PixverseInvalidApiKeyError ||
        e instanceof PixverseCliNotAvailableError
      ) {
        warning = e.message;
      } else {
        throw e;
      }
    }

    const updated = await prisma.menuItem.update({
      where: { id: menu.id },
      data: { imageUrl },
      select: { id: true, name: true, description: true, rating: true, imageUrl: true },
    });

    return NextResponse.json({ menu: updated, warning });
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

