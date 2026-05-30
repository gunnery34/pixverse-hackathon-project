import { z } from "zod";

export const PlaceCandidateSchema = z.object({
  name: z.string().min(1),
  address: z.string().nullable().optional(),
  city: z.string().nullable().optional(),
  province: z.string().nullable().optional(),
  rating: z.number().min(0).max(5).nullable().optional(),
  sourceUrl: z.string().url().nullable().optional(),
});

export const PlaceCandidateListSchema = z.array(PlaceCandidateSchema).max(15);

export const MenuCandidateSchema = z.object({
  name: z.string().min(1),
  description: z.string().nullable().optional(),
  rating: z.number().min(0).max(5),
  // untuk Pixserve adapter (stub), kita pakai prompt text dulu
  imagePrompt: z.string().nullable().optional(),
});

export const MenuCandidateListSchema = z.array(MenuCandidateSchema).max(10);
