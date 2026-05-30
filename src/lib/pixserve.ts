/**
 * Adapter Pixverse (generate "gambar" menu).
 *
 * Default: pakai PixVerse CLI (karena user sudah login di laptop) untuk generate IMAGE.
 * CLI memakai OAuth token lokal (tidak perlu simpan API key di project).
 *
 * Fallback: PixVerse Platform OpenAPI (opsional) — ini mainly video, jadi kurang ideal untuk "photo".
 */

export class PixverseInsufficientBalanceError extends Error {
  code = "PIXVERSE_INSUFFICIENT_BALANCE" as const;
}

export class PixverseInvalidApiKeyError extends Error {
  code = "PIXVERSE_INVALID_API_KEY" as const;
}

export class PixverseCliNotAvailableError extends Error {
  code = "PIXVERSE_CLI_NOT_AVAILABLE" as const;
}

function isInsufficientBalanceMessage(msg: string) {
  const m = msg.toLowerCase();
  return m.includes("insufficient balance") || m.includes("top up") || m.includes("top-up");
}

function isInvalidApiKeyMessage(msg: string) {
  const m = msg.toLowerCase();
  return m.includes("apikey is not registered") || m.includes("api key is not registered");
}

function safeJsonFromStdout(text: string): unknown {
  // CLI biasanya output JSON murni, tapi jaga-jaga ada log.
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start >= 0 && end > start) {
    return JSON.parse(text.slice(start, end + 1));
  }
  return JSON.parse(text);
}

function extractUrlFromCliJson(json: any): string | null {
  if (!json || typeof json !== "object") return null;
  return (
    json.url ||
    json.image_url ||
    json.imageUrl ||
    json.image?.url ||
    json.asset?.url ||
    json.result?.url ||
    null
  );
}

function extractIdFromCliJson(json: any): string | number | null {
  if (!json || typeof json !== "object") return null;
  return json.image_id ?? json.imageId ?? json.id ?? json.asset_id ?? json.assetId ?? null;
}

function extractImageIdFromErrorText(text: string): string | null {
  // Contoh output json:
  // { "error": "Image generation failed (status: 8, image_id: 4055...)", ... }
  const m = text.match(/image_id:\s*([0-9]+)/i);
  return m?.[1] ?? null;
}

async function pixverseCliCreateImage(args: { prompt: string; aspectRatio?: string; timeoutMs?: number }) {
  const { execFile } = await import("node:child_process");
  const { promisify } = await import("node:util");
  const pExec = promisify(execFile);

  // Note: pixverse CLI butuh Node >= 20 di mesin user.
  // Di runtime Next.js server lokal user, command ini akan jalan di laptop user.
  let stdout: string;
  let stderr: string | undefined;

  try {
    const timeoutSec = Math.max(30, Math.ceil((args.timeoutMs ?? 30000) / 1000));
    const res = await pExec(
      "pixverse",
      [
        "create",
        "image",
        "--prompt",
        args.prompt,
        "--aspect-ratio",
        args.aspectRatio ?? "1:1",
        "--timeout",
        String(timeoutSec),
        "--json",
      ],
      { timeout: timeoutSec * 1000 + 5000, maxBuffer: 10 * 1024 * 1024 },
    );
    stdout = res.stdout ?? "";
    stderr = res.stderr ?? "";
  } catch (e: any) {
    const msg = String(e?.stderr || e?.stdout || e?.message || e);
    // CLI punya exit code khusus; tapi kita surfacing message aja.
    throw new Error(`Pixverse CLI gagal: ${msg}`);
  }

  // kalau CLI ngasih error di stderr, ikut tampilkan biar kebaca
  if (stderr && /error|failed|insufficient|unauth|login/i.test(stderr)) {
    // jangan langsung throw kalau stdout ada json yang valid
  }

  const json = safeJsonFromStdout(stdout);
  const url = extractUrlFromCliJson(json);
  if (url) return { url };

  // Fallback: kadang mode --json ngasih error "status: 8" tapi tetap menyebut image_id.
  const jsonAny = json as any;
  const id =
    extractIdFromCliJson(json) ??
    (typeof jsonAny?.error === "string" ? extractImageIdFromErrorText(jsonAny.error) : null);
  if (!id) return { url: null };

  try {
    const waited = await pExec("pixverse", ["task", "wait", String(id), "--json"], {
      timeout: 5 * 60 * 1000,
      maxBuffer: 10 * 1024 * 1024,
    });
    const j2 = safeJsonFromStdout(waited.stdout ?? "");
    const url2 = extractUrlFromCliJson(j2);
    if (url2) return { url: url2 };
  } catch {
    // ignore
  }

  // Last fallback: asset info
  try {
    const info = await pExec("pixverse", ["asset", "info", String(id), "--json"], {
      timeout: 60 * 1000,
      maxBuffer: 10 * 1024 * 1024,
    });
    const j3 = safeJsonFromStdout(info.stdout ?? "");
    const url3 = extractUrlFromCliJson(j3);
    return { url: url3 ?? null };
  } catch {
    return { url: null };
  }
}

async function pixverseGetBalance(args: { apiKey: string; baseUrl: string; traceId: string }) {
  const res = await fetch(`${args.baseUrl}/openapi/v2/account/balance`, {
    headers: {
      "API-KEY": args.apiKey,
      "ai-trace-id": args.traceId,
    },
    cache: "no-store",
  });
  if (!res.ok) return null;
  const json = (await res.json()) as {
    ErrCode?: number;
    ErrMsg?: string;
    Resp?: { credit_monthly?: number; credit_package?: number };
  };
  return json.Resp ?? null;
}

async function downloadToTemp(url: string, destPath: string) {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Gagal download media Pixverse (${res.status})`);
  }
  const arrayBuffer = await res.arrayBuffer();
  const buf = Buffer.from(arrayBuffer);
  const fs = await import("node:fs/promises");
  await fs.writeFile(destPath, buf);
}

async function ensureDir(dir: string) {
  const fs = await import("node:fs/promises");
  await fs.mkdir(dir, { recursive: true });
}

async function extractFirstFrameToJpg(args: { videoPath: string; outPath: string }) {
  // avoid huge deps; call ffmpeg binary
  const { execFile } = await import("node:child_process");
  const { promisify } = await import("node:util");
  const pExec = promisify(execFile);

  // -frames:v 1 = extract 1 frame
  // -q:v 2 = good quality
  await pExec("ffmpeg", ["-y", "-i", args.videoPath, "-frames:v", "1", "-q:v", "2", args.outPath], {
    maxBuffer: 10 * 1024 * 1024,
  });
}

export async function pixserveGenerateFoodImage(input: {
  title: string;
  prompt?: string | null;
  timeoutMs?: number;
}): Promise<{ imageUrl: string }> {
  const provider = (process.env.PIXVERSE_PROVIDER || "cli").toLowerCase(); // cli | api

  // 1) Prefer CLI (user already logged in on laptop)
  if (provider === "cli") {
    const prompt =
      input.prompt?.trim() ||
      `Food photography, close-up, studio lighting, appetizing, high detail: ${input.title}`;

    const { url } = await pixverseCliCreateImage({
      prompt,
      aspectRatio: "1:1",
      timeoutMs: input.timeoutMs,
    });
    if (!url) {
      throw new PixverseCliNotAvailableError(
        "Pixverse CLI tidak mengembalikan URL. Pastikan `pixverse auth login` sudah sukses dan coba lagi.",
      );
    }
    return { imageUrl: url };
  }

  // 2) Fallback: Platform OpenAPI (video-based)
  const apiKey = process.env.PIXVERSE_API_KEY;
  const baseUrl = process.env.PIXVERSE_BASE_URL || "https://app-api.pixverse.ai";
  const outputMode = (process.env.PIXVERSE_OUTPUT_MODE || "photo").toLowerCase(); // photo | video

  if (!apiKey) {
    throw new Error(
      "PIXVERSE_API_KEY belum di-set. Isi di .env.local supaya gambar menu bisa digenerate dari Pixverse.",
    );
  }

  const traceId =
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now()}-${Math.random().toString(16).slice(2)}`;

  const generationPrompt =
    input.prompt?.trim() ||
    `Food photography, close-up, studio lighting, appetizing, high detail: ${input.title}`;

  // 1) request generation
  const genRes = await fetch(`${baseUrl}/openapi/v2/video/text/generate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "API-KEY": apiKey,
      "Ai-trace-id": traceId,
    },
    body: JSON.stringify({
      aspect_ratio: "1:1",
      // v6/c1 support 1~15 seconds, we keep it ultra-cheap for thumbnails
      duration: 1,
      model: "v6",
      prompt: generationPrompt,
      quality: "360p",
      generate_audio_switch: false,
    }),
    cache: "no-store",
  });

  if (!genRes.ok) {
    const text = await genRes.text().catch(() => "");
    if (isInsufficientBalanceMessage(text)) {
      const bal = await pixverseGetBalance({ apiKey, baseUrl, traceId });
      const hint = bal
        ? ` (API balance: monthly=${bal.credit_monthly ?? 0}, package=${bal.credit_package ?? 0})`
        : "";
      throw new PixverseInsufficientBalanceError(
        `Pixverse credit tidak cukup. Tidak bisa generate thumbnail via Pixverse.${hint}`,
      );
    }
    throw new Error(`Pixverse generate failed (${genRes.status}): ${text}`);
  }

  const genJson = (await genRes.json()) as {
    ErrCode?: number;
    ErrMsg?: string;
    Resp?: { video_id?: number };
  };
  if (genJson.ErrCode && genJson.ErrCode !== 0) {
    if (genJson.ErrMsg && isInvalidApiKeyMessage(genJson.ErrMsg)) {
      throw new PixverseInvalidApiKeyError(
        'API key Pixverse kamu tidak terdaftar di "PixVerse Platform API". Pastikan kamu pakai API key dari https://platform.pixverse.ai (menu "API Keys"), bukan key dari app/consumer.',
      );
    }
    if (genJson.ErrMsg && isInsufficientBalanceMessage(genJson.ErrMsg)) {
      const bal = await pixverseGetBalance({ apiKey, baseUrl, traceId });
      const hint = bal
        ? ` (API balance: monthly=${bal.credit_monthly ?? 0}, package=${bal.credit_package ?? 0})`
        : "";
      throw new PixverseInsufficientBalanceError(
        `Pixverse credit tidak cukup. Tidak bisa generate thumbnail via Pixverse.${hint}`,
      );
    }
    throw new Error(`Pixverse generate error (${genJson.ErrCode}): ${genJson.ErrMsg ?? "unknown"}`);
  }
  const videoId = genJson.Resp?.video_id;
  if (!videoId) {
    if (genJson.ErrMsg && isInsufficientBalanceMessage(genJson.ErrMsg)) {
      const bal = await pixverseGetBalance({ apiKey, baseUrl, traceId });
      const hint = bal
        ? ` (API balance: monthly=${bal.credit_monthly ?? 0}, package=${bal.credit_package ?? 0})`
        : "";
      throw new PixverseInsufficientBalanceError(
        `Pixverse credit tidak cukup. Tidak bisa generate thumbnail via Pixverse.${hint}`,
      );
    }
    if (genJson.ErrMsg && isInvalidApiKeyMessage(genJson.ErrMsg)) {
      throw new PixverseInvalidApiKeyError(
        'API key Pixverse kamu tidak terdaftar di "PixVerse Platform API". Pastikan kamu pakai API key dari https://platform.pixverse.ai (menu "API Keys"), bukan key dari app/consumer.',
      );
    }
    throw new Error(`Pixverse generate: tidak dapat video_id (${genJson.ErrMsg ?? "unknown"})`);
  }

  // 2) poll status
  const timeoutMs = Number(process.env.PIXVERSE_POLL_TIMEOUT_MS || 90000);
  const intervalMs = Number(process.env.PIXVERSE_POLL_INTERVAL_MS || 2500);
  const started = Date.now();

  while (Date.now() - started < timeoutMs) {
    const statusRes = await fetch(`${baseUrl}/openapi/v2/video/result/${videoId}`, {
      headers: {
        "API-KEY": apiKey,
        "Ai-trace-id": traceId,
      },
      cache: "no-store",
    });

    if (!statusRes.ok) {
      const t = await statusRes.text().catch(() => "");
      throw new Error(`Pixverse status failed (${statusRes.status}): ${t}`);
    }

    const statusJson = (await statusRes.json()) as {
      ErrCode?: number;
      ErrMsg?: string;
      Resp?: { status?: number; url?: string };
    };
    const status = statusJson.Resp?.status;
    const url = statusJson.Resp?.url;

    if (status === 1 && url) {
      if (outputMode === "video") return { imageUrl: url };

      // outputMode = photo -> extract first frame to /public/generated/menu
      try {
        const path = await import("node:path");
        const crypto = await import("node:crypto");
        const fs = await import("node:fs/promises");

        const hash = crypto
          .createHash("sha1")
          .update(`${input.title}::${url}`)
          .digest("hex")
          .slice(0, 16);

        const publicDir = path.join(process.cwd(), "public", "generated", "menu");
        const outFile = path.join(publicDir, `${hash}.jpg`);
        const outUrl = `/generated/menu/${hash}.jpg`;

        // if already exists, reuse
        try {
          await fs.access(outFile);
          return { imageUrl: outUrl };
        } catch {
          // continue
        }

        await ensureDir(publicDir);

        const tmpDir = path.join(process.cwd(), ".tmp");
        await ensureDir(tmpDir);
        const tmpVideo = path.join(tmpDir, `${hash}.mp4`);

        await downloadToTemp(url, tmpVideo);
        await extractFirstFrameToJpg({ videoPath: tmpVideo, outPath: outFile });

        // best-effort cleanup
        fs.unlink(tmpVideo).catch(() => undefined);

        return { imageUrl: outUrl };
      } catch {
        // kalau gagal extract (mis. env ga boleh write), fallback ke video url
        return { imageUrl: url };
      }
    }
    if (status === 7) throw new Error("Pixverse: moderation failed");
    if (status === 8) throw new Error("Pixverse: generation failed");

    // wait
    // eslint-disable-next-line no-await-in-loop
    await new Promise((r) => setTimeout(r, intervalMs));
  }

  throw new Error("Pixverse: timeout menunggu hasil (coba lagi nanti)");
}
