"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import PlaceDialog from "./place-dialog";

export type PlaceListItem = {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  province: string | null;
  lat: number;
  lng: number;
  rating: number | null;
  sourceUrl: string | null;
};

const MapView = dynamic(() => import("./map-view"), { ssr: false });

export default function SearchApp() {
  const [prompt, setPrompt] = useState("carikan gw ramen yang enak di jakbar");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [places, setPlaces] = useState<PlaceListItem[]>([]);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [dialogPlaceId, setDialogPlaceId] = useState<string | null>(null);

  const selectedPlace = useMemo(
    () => places.find((p) => p.id === selectedPlaceId) ?? null,
    [places, selectedPlaceId],
  );

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    setPlaces([]);
    setSelectedPlaceId(null);

    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || `Request gagal (${res.status})`);
      }
      const data = (await res.json()) as { places: PlaceListItem[] };
      setPlaces(data.places);
      setSelectedPlaceId(data.places[0]?.id ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi error yang tidak diketahui");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex flex-wrap items-center justify-between gap-2">
            <span>Cari rekomendasi tempat</span>
            <Badge variant="secondary">Max 15 hasil · Indonesia</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row">
            <Input
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder='contoh: "carikan gw ramen yang enak di jakbar"'
            />
            <Button type="submit" disabled={loading || !prompt.trim()}>
              {loading ? "Mencari..." : "Cari"}
            </Button>
          </form>
          {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
        <Card className="min-h-[520px]">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Hasil</CardTitle>
          </CardHeader>
          <CardContent className="h-[460px]">
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : places.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Belum ada hasil. Ketik prompt lalu klik <span className="font-medium">Cari</span>.
              </p>
            ) : (
              <ScrollArea className="h-full pr-3">
                <div className="space-y-3">
                  {places.map((p, idx) => {
                    const active = p.id === selectedPlaceId;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedPlaceId(p.id)}
                        onDoubleClick={() => setDialogPlaceId(p.id)}
                        className={[
                          "w-full rounded-xl border p-3 text-left transition-colors",
                          active ? "border-primary bg-primary/5" : "hover:bg-muted",
                        ].join(" ")}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate font-medium">
                              {idx + 1}. {p.name}
                            </p>
                            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                              {p.address || [p.city, p.province].filter(Boolean).join(", ") || "-"}
                            </p>
                          </div>
                          {typeof p.rating === "number" ? (
                            <Badge variant="outline">{p.rating.toFixed(1)}</Badge>
                          ) : null}
                        </div>
                        <div className="mt-2 flex items-center justify-between">
                          <p className="text-xs text-muted-foreground">
                            Klik: pindah map · Double-click: detail
                          </p>
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDialogPlaceId(p.id);
                            }}
                          >
                            Detail
                          </Button>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>

        <Card className="min-h-[520px] overflow-hidden">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Peta</CardTitle>
          </CardHeader>
          <CardContent className="h-[460px]">
            <MapView
              places={places}
              selectedPlace={selectedPlace}
              onMarkerClick={(placeId) => {
                setSelectedPlaceId(placeId);
                setDialogPlaceId(placeId);
              }}
            />
          </CardContent>
        </Card>
      </div>

      <PlaceDialog
        placeId={dialogPlaceId}
        open={!!dialogPlaceId}
        onOpenChange={(open) => {
          if (!open) setDialogPlaceId(null);
        }}
      />
    </div>
  );
}

