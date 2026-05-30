"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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

export default function OnePageSearch() {
  const [prompt, setPrompt] = useState("carikan gw ramen yang enak di jakbar");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [mapKey, setMapKey] = useState(0);

  const [open, setOpen] = useState(false);
  const [places, setPlaces] = useState<PlaceListItem[]>([]);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [detailPlaceId, setDetailPlaceId] = useState<string | null>(null);

  const selectedPlace = useMemo(
    () => places.find((p) => p.id === selectedPlaceId) ?? null,
    [places, selectedPlaceId],
  );

  async function doSearch() {
    if (!prompt.trim()) return;

    setError(null);
    setWarning(null);
    setLoading(true);
    setPlaces([]);
    setSelectedPlaceId(null);
    setOpen(true);
    setHasSearched(true);
    // remount map biar Leaflet langsung render benar di dalam Dialog
    setMapKey((v) => v + 1);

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
      const data = (await res.json()) as { places: PlaceListItem[]; warning?: string | null };
      setPlaces(data.places);
      setSelectedPlaceId(data.places[0]?.id ?? null);
      setWarning(data.warning ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi error yang tidak diketahui");
    } finally {
      setLoading(false);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    await doSearch();
  }

  return (
    <>
      {/* Form inline di landing */}
      <form
        onSubmit={onSubmit}
        className="mx-auto mt-8 flex w-full max-w-2xl flex-col gap-3 sm:flex-row"
      >
        <Input
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          name="q"
          placeholder='contoh: "carikan gw ramen yang enak di jakbar"'
          className="h-12 border-white/10 bg-white/5 text-white placeholder:text-zinc-500 focus-visible:ring-violet-500/40"
        />
        <Button
          type="button"
          disabled={loading || !prompt.trim()}
          onClick={doSearch}
          className="h-12 bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500"
        >
          {loading ? "Mencari..." : "Cari"}
        </Button>
      </form>
      <p className="mx-auto mt-3 max-w-2xl text-center text-xs text-zinc-400">
        Tips: makin spesifik makin bagus — mis. “ramen halal, budget 50-100k, jakbar”.
      </p>

      {/* Modal hasil */}
      <Dialog
        open={open}
        onOpenChange={(v) => {
          setOpen(v);
          if (!v) {
            setPlaces([]);
            setSelectedPlaceId(null);
            setError(null);
            setLoading(false);
          }
        }}
      >
        {/* pakai ! (important) biar override default max-w dialog (sm:max-w-sm) */}
        <DialogContent className="!w-screen !max-w-none h-[90vh] border-white/10 bg-zinc-950 text-zinc-50 sm:!w-screen sm:!max-w-none">
          <DialogHeader>
            <DialogTitle className="flex flex-wrap items-center gap-2">
              <span>Hasil rekomendasi</span>
              <Badge className="border-white/10 bg-white/5 text-zinc-200">Max 15 · Indonesia</Badge>
            </DialogTitle>
            <p className="text-sm text-zinc-400">
              Prompt: <span className="text-zinc-200">{prompt}</span>
            </p>
          </DialogHeader>

          {error ? <p className="text-sm text-red-400">{error}</p> : null}
          {warning ? <p className="text-xs text-amber-300">{warning}</p> : null}

          <div className="grid h-[calc(90vh-140px)] gap-4 lg:grid-cols-[380px_1fr]">
            <div className="h-full rounded-2xl border border-white/10 bg-white/5 p-3">
              {loading ? (
                <div className="space-y-3 p-2">
                  {Array.from({ length: 7 }).map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full bg-white/10" />
                  ))}
                </div>
              ) : places.length === 0 ? (
                <div className="p-2">
                  <p className="text-sm text-zinc-300">
                    {hasSearched ? "Tidak ada hasil untuk prompt ini." : "Belum ada hasil."}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Coba lebih spesifik, misalnya: “ramen halal di jakbar, budget 50-100k”.
                  </p>
                </div>
              ) : (
                <ScrollArea className="h-full pr-3">
                  <div className="space-y-3 p-2">
                    {places.map((p, idx) => {
                      const active = p.id === selectedPlaceId;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setSelectedPlaceId(p.id)}
                          className={[
                            "w-full rounded-xl border p-3 text-left transition-colors",
                            "border-white/10 bg-black/20 hover:bg-white/5",
                            active ? "ring-1 ring-violet-500/40" : "",
                          ].join(" ")}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="truncate font-medium text-white">
                                {idx + 1}. {p.name}
                              </p>
                              <p className="mt-1 line-clamp-2 text-xs text-zinc-400">
                                {p.address || [p.city, p.province].filter(Boolean).join(", ") || "-"}
                              </p>
                            </div>
                            {typeof p.rating === "number" ? (
                              <Badge className="border-white/10 bg-white/5 text-zinc-200">
                                {p.rating.toFixed(1)}
                              </Badge>
                            ) : null}
                          </div>
                          <div className="mt-3 flex items-center justify-between gap-3">
                            <p className="text-[11px] text-zinc-500">Klik untuk pindah peta</p>
                            <button
                              type="button"
                              className="text-[11px] text-violet-300 hover:text-violet-200"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDetailPlaceId(p.id);
                              }}
                            >
                              Lihat menu →
                            </button>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </ScrollArea>
              )}
            </div>

            <div className="h-full overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-3">
              <div className="h-full overflow-hidden rounded-xl">
                <MapView
                  key={mapKey}
                  places={places}
                  selectedPlace={selectedPlace}
                  onMarkerClick={(placeId) => {
                    setSelectedPlaceId(placeId);
                    setDetailPlaceId(placeId);
                  }}
                />
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <PlaceDialog
        placeId={detailPlaceId}
        open={!!detailPlaceId}
        onOpenChange={(v) => {
          if (!v) setDetailPlaceId(null);
        }}
      />
    </>
  );
}
