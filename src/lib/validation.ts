import { z } from "zod"

/** Optional phone. Accepts "+<country><number>" or a 10-digit Indian mobile; stores E.164 (e.g. +919876543210). */
export const optionalPhone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s()-]/g, ""))
  .transform((v) => (/^[6-9]\d{9}$/.test(v) ? `+91${v}` : v))
  .refine((v) => v === "" || /^\+[1-9]\d{6,14}$/.test(v), "Enter a 10-digit mobile number or +country code and number")
  .transform((v) => v || null)

export const password = z.string().min(8, "Password must be at least 8 characters").max(72, "Password is too long")
