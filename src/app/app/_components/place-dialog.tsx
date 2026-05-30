"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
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
            i < full ? "fill-yellow-500 text-yellow-500" : "text-muted-foreground",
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
  const [place, setPlace] = useState<PlaceInfo | null>(null);
  const [menus, setMenus] = useState<MenuItem[]>([]);

  useEffect(() => {
    if (!open || !placeId) return;

    let cancelled = false;
    setLoading(true);
    setError(null);
    setPlace(null);
    setMenus([]);

    fetch(`/api/places/${placeId}/menus`)
      .then(async (res) => {
        if (!res.ok) {
          const data = (await res.json().catch(() => null)) as { error?: string } | null;
          throw new Error(data?.error || `Request gagal (${res.status})`);
        }
        return (await res.json()) as { place: PlaceInfo; menus: MenuItem[] };
      })
      .then((data) => {
        if (cancelled) return;
        setPlace(data.place);
        setMenus(data.menus);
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            <span>{place?.name ?? (loading ? "Memuat..." : "Detail resto")}</span>
            {place?.rating != null ? <Badge variant="outline">{place.rating.toFixed(1)}</Badge> : null}
          </DialogTitle>
          {place ? (
            <p className="text-sm text-muted-foreground">
              {place.address || [place.city, place.province].filter(Boolean).join(", ") || "-"}
            </p>
          ) : null}
        </DialogHeader>

        <Separator />

        {error ? <p className="text-sm text-destructive">{error}</p> : null}

        {loading ? (
          <div className="grid gap-3 md:grid-cols-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex gap-3 rounded-xl border p-3">
                <Skeleton className="h-20 w-28" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : menus.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada menu.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {menus.map((m) => (
              <div key={m.id} className="flex gap-3 rounded-xl border p-3">
                <div className="relative h-20 w-28 overflow-hidden rounded-lg bg-muted">
                  {m.imageUrl ? (
                    <Image
                      src={m.imageUrl}
                      alt={m.name}
                      fill
                      sizes="112px"
                      className="object-cover"
                    />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate font-medium">{m.name}</p>
                    <Stars value={m.rating} />
                  </div>
                  {m.description ? (
                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{m.description}</p>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}

        {place?.sourceUrl ? (
          <p className="text-xs text-muted-foreground">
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

