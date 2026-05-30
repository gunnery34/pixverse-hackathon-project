import { GoogleGenerativeAI } from "@google/generative-ai";
import { MenuCandidateListSchema, PlaceCandidateListSchema } from "@/lib/schemas";

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY belum diset");
  return new GoogleGenerativeAI(apiKey);
}

function getModel() {
  const genAI = getGeminiClient();
  const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
  return genAI.getGenerativeModel({ model });
}

function safeJsonParse<T>(text: string): T {
  // Kadang LLM suka nambahin whitespace. Kita keep strict: harus JSON murni.
  return JSON.parse(text) as T;
}

async function generateJsonWithFallback(prompt: string) {
  const genAI = getGeminiClient();

  const preferred = process.env.GEMINI_MODEL || "gemini-2.0-flash";
  const candidates = [
    preferred,
    "gemini-2.0-flash",
    "gemini-2.5-flash",
    "gemini-1.5-flash-latest",
  ];

  let lastErr: unknown = null;

  for (const modelName of Array.from(new Set(candidates))) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.5,
          responseMimeType: "application/json",
        },
      });
      return result.response.text();
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      // Kalau model tidak tersedia, coba fallback berikutnya.
      if (msg.includes("404") || msg.includes("not found") || msg.includes("is not found")) {
        continue;
      }
      throw err;
    }
  }

  throw lastErr instanceof Error
    ? lastErr
    : new Error("Gagal memanggil Gemini: tidak ada model yang kompatibel");
}

export async function geminiSearchPlaces(prompt: string) {
  const fullPrompt = [
    "Kamu adalah asisten pencarian tempat makan di Indonesia.",
    "Tugas: dari prompt user, keluarkan maksimal 15 rekomendasi tempat (restaurant/food stall) di Indonesia saja.",
    "",
    "PENTING:",
    "- Output HARUS JSON murni (tanpa markdown, tanpa backticks).",
    "- Bentuk output: array JSON.",
    "- Setiap item WAJIB punya: name. Field lain opsional.",
    "- JANGAN isi koordinat. Nanti sistem akan cari koordinat via OpenStreetMap geocoding.",
    "- Jika prompt mengarah ke luar Indonesia, kembalikan array kosong [].",
    "",
    "Schema per item:",
    "{",
    '  "name": string,',
    '  "address": string | null,',
    '  "city": string | null,',
    '  "province": string | null,',
    '  "rating": number | null,',
    '  "sourceUrl": string | null',
    "}",
    "",
    `Prompt user: ${prompt}`,
  ].join("\n");

  const raw = await generateJsonWithFallback(fullPrompt);
  const json = safeJsonParse<unknown>(raw);
  return PlaceCandidateListSchema.parse(json);
}

export async function geminiGenerateMenus(input: {
  placeName: string;
  placeAddress?: string | null;
  city?: string | null;
  province?: string | null;
}) {
  const model = getModel();

  const fullPrompt = [
    "Kamu adalah asisten yang merangkum menu terenak dari sebuah tempat makan di Indonesia.",
    "Tugas: buat top 10 menu terbaik (max 10 item).",
    "",
    "PENTING:",
    "- Output HARUS JSON murni (tanpa markdown, tanpa backticks).",
    "- Bentuk output: array JSON (max 10).",
    "- Beri rating 0-5 (boleh desimal) menurut kamu berdasarkan popularitas/kelaziman.",
    "- Buat deskripsi singkat yang menggugah (1-2 kalimat).",
    "- Isi imagePrompt: deskripsi singkat untuk generate gambar makanan (bahasa Inggris lebih oke).",
    "",
    "Schema per item:",
    "{",
    '  "name": string,',
    '  "description": string | null,',
    '  "rating": number,',
    '  "imagePrompt": string | null',
    "}",
    "",
    `Resto: ${input.placeName}`,
    `Alamat: ${input.placeAddress ?? "-"}`,
    `Kota: ${input.city ?? "-"}`,
    `Provinsi: ${input.province ?? "-"}`,
  ].join("\n");

  const raw = await generateJsonWithFallback(fullPrompt);
  const json = safeJsonParse<unknown>(raw);
  return MenuCandidateListSchema.parse(json);
}
