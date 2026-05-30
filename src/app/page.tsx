import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import OnePageSearch from "./_components/one-page-search";

export default function Home() {
  return (
    <div className="flex-1 bg-black text-zinc-50">
      {/* background */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        {/* grid + mask ala Linkify */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#161616_1px,transparent_1px),linear-gradient(to_bottom,#161616_1px,transparent_1px)] bg-[size:3rem_3rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_110%)]" />

        {/* glow */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(124,58,237,0.22),transparent_55%),radial-gradient(ellipse_at_30%_30%,rgba(236,72,153,0.14),transparent_45%),radial-gradient(ellipse_at_70%_40%,rgba(59,130,246,0.12),transparent_45%)]" />
        <div className="absolute inset-0 bg-gradient-to-b from-black via-black to-black/90" />
      </div>

      <header className="sticky top-0 z-20 border-b border-white/10 bg-black/60 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-fuchsia-500 to-indigo-500 shadow-[0_0_30px_rgba(124,58,237,0.35)]" />
            <div className="leading-tight">
              <p className="font-semibold tracking-tight">RasaMap</p>
              <p className="text-xs text-zinc-400">Database tempat makan enak di Indonesia</p>
            </div>
          </div>

          <nav className="hidden items-center gap-6 text-sm text-zinc-300 md:flex">
            <a className="hover:text-white" href="#fitur">
              Fitur
            </a>
            <a className="hover:text-white" href="#cara-kerja">
              Cara kerja
            </a>
            <a className="hover:text-white" href="#pricing">
              Pricing
            </a>
            <a className="hover:text-white" href="#testimoni">
              Testimoni
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <Badge className="hidden border-white/10 bg-white/5 text-zinc-200 md:inline-flex">
              Indonesia only
            </Badge>
            <a
              href="#cari"
              className={buttonVariants({ variant: "ghost" }) + " text-zinc-200 hover:text-white"}
            >
              Cari
            </a>
            <a
              href="#cari"
              className={
                buttonVariants({ variant: "default" }) +
                " bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500"
              }
            >
              Coba sekarang
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4">
        {/* HERO */}
        <section className="py-16 md:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-zinc-200">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Gemini → rekomendasi → peta → menu terbaik
            </div>

            <h1 className="font-[var(--font-aeonik)] text-balance text-5xl font-semibold tracking-tight md:text-6xl">
              Smart discovery
              <span className="block">
                with{" "}
                <span className="bg-gradient-to-r from-violet-400 to-fuchsia-400 bg-clip-text text-transparent">
                  Precision
                </span>
              </span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-pretty text-lg text-zinc-300">
              User cukup ngetik prompt:{" "}
              <span className="font-medium text-white">“carikan gw ramen yang enak di jakbar”</span>. App
              bakal cari max 15 tempat di Indonesia, tampilkan list + peta, dan kasih rekomendasi menu terenak
              di tiap resto.
            </p>

            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <a
                href="#cari"
                className={
                  buttonVariants({ size: "lg" }) +
                  " bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500"
                }
              >
                Coba sekarang
              </a>
              <a
                href="#cara-kerja"
                className={
                  buttonVariants({ size: "lg", variant: "outline" }) +
                  " border-white/15 bg-white/5 text-white hover:bg-white/10"
                }
              >
                Lihat cara kerja
              </a>
            </div>

            <p className="mt-4 text-sm text-zinc-400">
              Stack: Next.js · shadcn/ui · Prisma + Neon · Leaflet (OpenStreetMap) · Gemini
            </p>

            {/* FORM inline (one-page) */}
            <div id="cari" className="scroll-mt-28" />
            <OnePageSearch />
          </div>

          {/* dashboard mock dihapus sesuai request */}
        </section>

        {/* FEATURES */}
        <section id="fitur" className="py-16">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-sm text-zinc-400">Fitur inti</p>
            <h2 className="font-[var(--font-aeonik)] mt-2 text-3xl font-semibold tracking-tight md:text-4xl">
              Bikin pengalaman “prompt → hasil” yang enak dilihat & cepat dipakai.
            </h2>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              {
                title: "Split view",
                desc: "Kiri list rekomendasi, kanan peta. Klik list → map fly-to marker.",
              },
              {
                title: "Menu terbaik",
                desc: "Klik resto → keluar menu terenak + rating 0–5 (AI-curated).",
              },
              {
                title: "DB-ready",
                desc: "Simpan query, tempat, dan menu ke Neon Postgres via Prisma (buat audit/cache).",
              },
            ].map((f) => (
              <Card
                key={f.title}
                className="group border-white/10 bg-white/5 transition hover:bg-white/[0.07]"
              >
                <CardContent className="p-6">
                  <div className="mb-4 h-10 w-10 rounded-xl bg-gradient-to-br from-violet-600/40 to-fuchsia-600/30 ring-1 ring-white/10 transition group-hover:shadow-[0_0_30px_rgba(124,58,237,0.2)]" />
                  <p className="font-medium text-white">{f.title}</p>
                  <p className="mt-2 text-sm text-zinc-300">{f.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="cara-kerja" className="py-16">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-sm text-zinc-400">Cara kerja</p>
            <h2 className="font-[var(--font-aeonik)] mt-2 text-3xl font-semibold tracking-tight md:text-4xl">
              Manajemen discovery dalam 3 langkah.
            </h2>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              {
                step: "01",
                title: "Tulis prompt",
                desc: "Masukin kebutuhan kamu: ramen, coffee, all you can eat, dll.",
              },
              {
                step: "02",
                title: "Pilih resto",
                desc: "Dapat max 15 hasil, klik list untuk pindah peta / marker.",
              },
              {
                step: "03",
                title: "Eksplor menu",
                desc: "Buka detail resto: menu terenak + rating (0–5) + info tambahan.",
              },
            ].map((s) => (
              <div
                key={s.step}
                className="rounded-2xl border border-white/10 bg-white/5 p-6"
              >
                <p className="text-sm font-medium text-zinc-400">{s.step}</p>
                <p className="mt-2 text-lg font-semibold text-white">{s.title}</p>
                <p className="mt-2 text-sm text-zinc-300">{s.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* PRICING (dummy) */}
        <section id="pricing" className="py-16">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-sm text-zinc-400">Pricing</p>
            <h2 className="font-[var(--font-aeonik)] mt-2 text-3xl font-semibold tracking-tight md:text-4xl">
              Pilih paket yang cocok.
            </h2>
            <p className="mt-3 text-sm text-zinc-300">
              Ini placeholder UI (biar mirip referensi). Nanti tinggal kamu tentuin plan & limit.
            </p>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              { name: "Starter", price: "Rp0", desc: "Cocok buat demo", highlight: false },
              { name: "Pro", price: "Rp49k", desc: "Untuk tim kecil", highlight: true },
              { name: "Business", price: "Rp99k", desc: "Untuk scale", highlight: false },
            ].map((p) => (
              <div
                key={p.name}
                className={[
                  "relative rounded-2xl border bg-white/5 p-6",
                  p.highlight
                    ? "border-transparent bg-gradient-to-b from-white/10 to-white/5"
                    : "border-white/10",
                ].join(" ")}
              >
                {p.highlight ? (
                  <div className="pointer-events-none absolute -inset-px rounded-2xl bg-gradient-to-r from-violet-600/60 to-fuchsia-600/60 opacity-60 blur-[6px]" />
                ) : null}
                <div className="relative">
                  {p.highlight ? (
                    <Badge className="mb-3 border-white/10 bg-white/10 text-white">
                      Most popular
                    </Badge>
                  ) : null}
                  <p className="text-lg font-semibold text-white">{p.name}</p>
                  <p className="mt-1 text-3xl font-semibold text-white">{p.price}</p>
                  <p className="mt-2 text-sm text-zinc-300">{p.desc}</p>
                  <div className="mt-5 space-y-2 text-sm text-zinc-200">
                    {["Max 15 hasil / query", "Top 10 menu", "Split view + peta"].map((x) => (
                      <div key={x} className="flex items-center gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-violet-400" />
                        <span>{x}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-6">
                    <Link
                      href="/app"
                      className={
                        buttonVariants({ size: "lg", variant: p.highlight ? "default" : "outline" }) +
                        (p.highlight
                          ? " w-full bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500"
                          : " w-full border-white/15 bg-white/5 text-white hover:bg-white/10")
                      }
                    >
                      Pilih {p.name}
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* TESTIMONIALS (dummy) */}
        <section id="testimoni" className="py-16">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-sm text-zinc-400">Testimoni</p>
            <h2 className="font-[var(--font-aeonik)] mt-2 text-3xl font-semibold tracking-tight md:text-4xl">
              What our users are saying
            </h2>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              {
                q: "Gila, prompt doang langsung dapet list + map. UX-nya enak.",
                a: "Adit, Jakarta",
              },
              {
                q: "Detail menu + rating bikin cepat mutusin mau pesan apa.",
                a: "Nadia, Bandung",
              },
              {
                q: "Enak buat jadi basis database kuliner Indonesia.",
                a: "Rama, Surabaya",
              },
            ].map((t) => (
              <div key={t.a} className="rounded-2xl border border-white/10 bg-white/5 p-6">
                <div className="flex gap-1 text-yellow-400">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <span key={i}>★</span>
                  ))}
                </div>
                <p className="mt-3 text-sm text-zinc-200">“{t.q}”</p>
                <p className="mt-4 text-xs text-zinc-400">{t.a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="py-20">
          <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-white/5 p-10 text-center">
            <div className="pointer-events-none absolute inset-0">
              <div className="absolute left-1/2 top-0 h-72 w-72 -translate-x-1/2 rounded-full bg-violet-600/30 blur-3xl" />
              <div className="absolute bottom-0 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-fuchsia-600/25 blur-3xl" />
            </div>
            <div className="relative">
              <h3 className="font-[var(--font-aeonik)] text-balance text-3xl font-semibold tracking-tight md:text-4xl">
                Step into the future of discovery
              </h3>
              <p className="mx-auto mt-3 max-w-2xl text-sm text-zinc-300">
                Kalau kamu setuju sama style ini, gue bisa lanjut refine micro-interaction + section copy supaya makin “Linkify vibes”.
              </p>
              <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                <a
                  href="#cari"
                  className={
                    buttonVariants({ size: "lg" }) +
                    " bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500"
                  }
                >
                  Cari sekarang
                </a>
                <a
                  href="#fitur"
                  className={
                    buttonVariants({ size: "lg", variant: "outline" }) +
                    " border-white/15 bg-white/5 text-white hover:bg-white/10"
                  }
                >
                  Lihat fitur
                </a>
              </div>
            </div>
          </div>
        </section>

        <footer className="border-t border-white/10 py-10 text-center text-xs text-zinc-500">
          © {new Date().getFullYear()} RasaMap — built with Next.js + shadcn/ui
        </footer>
      </main>
    </div>
  );
}
