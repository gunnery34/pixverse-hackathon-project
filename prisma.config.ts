import dotenv from "dotenv";
import { defineConfig } from "prisma/config";

// Prisma CLI tidak otomatis baca .env.local (itu behavior Next.js).
// Kita load .env.local supaya `prisma db push` bisa jalan.
dotenv.config({ path: ".env.local" });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Prisma v7: URL pindah ke prisma.config.ts
    url: process.env.DATABASE_URL ?? "",
  },
});
