"use client";

import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Star } from "lucide-react";

type MenuItem = {
  id: string;
  name: string;
  description: string | null;
  rating: number;
  imageUrl: string | null;
};

type PlaceInfo = {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  province: string | null;
  rating: number | null;
  sourceUrl: string | null;
};

function Stars({ value }: { value: number }) {
  const full = Math.max(0, Math.min(5, Math.round(value)));
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={[
            "h-4 w-4",
            i < full ? "fill-yellow-500 text-yellow-500" : "text-zinc-600",
          ].join(" ")}
        />
      ))}
    </div>
  );
}

export default function PlaceDialog({
  placeId,
  open,
  onOpenChange,
}: {
  placeId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [place, setPlace] = useState<PlaceInfo | null>(null);
  const [menus, setMenus] = useState<MenuItem[]>([]);

  const hasMissingPreviews = menus.some((m) => !m.imageUrl);

  useEffect(() => {
    if (!open || !placeId) return;

    let cancelled = false;
    setLoading(true);
    setError(null);
    setWarning(null);
    setPlace(null);
    setMenus([]);

    fetch(`/api/places/${placeId}/menus`)
      .then(async (res) => {
        if (!res.ok) {
          const data = (await res.json().catch(() => null)) as { error?: string } | null;
          throw new Error(data?.error || `Request gagal (${res.status})`);
        }
        return (await res.json()) as { place: PlaceInfo; menus: MenuItem[]; warning?: string | null };
      })
      .then((data) => {
        if (cancelled) return;
        setPlace(data.place);
        setMenus(data.menus);
        setWarning(data.warning ?? null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Terjadi error yang tidak diketahui");
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, placeId]);

  // Trigger generate preview per-menu (async, supaya tidak bikin loading mulu).
  useEffect(() => {
    if (!open || !placeId) return;
    if (loading || error) return;
    if (!hasMissingPreviews || menus.length === 0) return;

    let cancelled = false;
    const controller = new AbortController();

    const run = async () => {
      // Generate max 4 dulu biar ga boros & ga kepanjangan
      const targets = menus.filter((m) => !m.imageUrl).slice(0, 4);
      for (const m of targets) {
        if (cancelled) return;
        try {
          const res = await fetch(`/api/menu-items/${m.id}/preview`, {
            method: "POST",
            signal: controller.signal,
          });
          if (!res.ok) continue;
          const data = (await res.json()) as { menu?: MenuItem; warning?: string | null };
          if (cancelled) return;
          if (data.warning) setWarning(data.warning);
          if (data.menu) {
            setMenus((prev) => prev.map((x) => (x.id === data.menu!.id ? data.menu! : x)));
          }
        } catch {
          // ignore
        }
      }
    };

    // delay agak lama, karena sekarang API menus sudah coba generate beberapa preview saat skeleton.
    const t = setTimeout(() => void run(), 4000);
    return () => {
      cancelled = true;
      controller.abort();
      clearTimeout(t);
    };
  }, [open, placeId, loading, error, hasMissingPreviews, menus]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* modal tetap center, tapi dibuat lebih "panjang"/lebar */}
      {/* pakai ! (important) biar override default max-w dialog (sm:max-w-sm) */}
      <DialogContent className="!w-[94vw] sm:!w-[92vw] !max-w-none border-white/10 bg-zinc-950 text-zinc-50">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            <span>{place?.name ?? (loading ? "Memuat..." : "Detail resto")}</span>
            {place?.rating != null ? (
              <Badge className="border-white/10 bg-white/5 text-zinc-200">{place.rating.toFixed(1)}</Badge>
            ) : null}
          </DialogTitle>
          {place ? (
            <p className="text-sm text-zinc-400">
              {place.address || [place.city, place.province].filter(Boolean).join(", ") || "-"}
            </p>
          ) : null}
        </DialogHeader>

        <Separator className="bg-white/10" />

        {error ? <p className="text-sm text-red-400">{error}</p> : null}
        {warning ? <p className="text-xs text-amber-300">{warning}</p> : null}
        {!error && menus.length > 0 && hasMissingPreviews ? (
          <p className="text-xs text-zinc-500">Sedang generate preview gambar…</p>
        ) : null}

        <ScrollArea className="max-h-[70vh] pr-3">
          {loading ? (
            <div className="grid gap-3 md:grid-cols-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <div className="grid grid-cols-12 gap-3">
                    <div className="col-span-12 sm:col-span-3">
                      <Skeleton className="aspect-square w-full bg-white/10" />
                    </div>
                    <div className="col-span-12 sm:col-span-9 space-y-2">
                      <Skeleton className="h-4 w-3/4 bg-white/10" />
                      <Skeleton className="h-4 w-full bg-white/10" />
                      <Skeleton className="h-4 w-1/2 bg-white/10" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : menus.length === 0 ? (
            <p className="text-sm text-zinc-400">Belum ada menu.</p>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {menus.map((m) => (
                <div key={m.id} className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <div className="grid grid-cols-12 gap-3">
                    <div className="col-span-12 sm:col-span-3">
                      <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-white/5">
                        {m.imageUrl ? (
                          m.imageUrl.endsWith(".mp4") ? (
                            // Pixverse output biasanya video URL
                            <video
                              src={m.imageUrl}
                              className="h-full w-full object-cover"
                              muted
                              playsInline
                              autoPlay
                              loop
                            />
                          ) : (
                            <img
                              src={m.imageUrl}
                              alt={m.name}
                              className="h-full w-full object-cover"
                              loading="lazy"
                            />
                          )
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-xs text-zinc-500">
                            Preview belum tersedia
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="col-span-12 sm:col-span-9 min-w-0">
                      <div className="flex items-start justify-between gap-3">
                        <p className="truncate font-medium text-white">{m.name}</p>
                        <Stars value={m.rating} />
                      </div>
                      {m.description ? (
                        <p className="mt-2 text-sm text-zinc-300">{m.description}</p>
                      ) : (
                        <p className="mt-2 text-sm text-zinc-500">—</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>

        {place?.sourceUrl ? (
          <p className="text-xs text-zinc-500">
            Sumber:{" "}
            <a className="underline" href={place.sourceUrl} target="_blank" rel="noreferrer">
              {place.sourceUrl}
            </a>
          </p>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
