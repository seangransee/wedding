"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { ADMIN_COOKIE_NAME, ADMIN_PASSWORD } from "@/lib/cookies";
import { saveTableInsertCrop } from "@/lib/db";
import { clampTableInsertCrop, tableInsertPlaceForPhoto, type TableInsertCrop } from "@/lib/table-inserts";

export type SaveCropResult = { ok: true; crop: TableInsertCrop } | { ok: false; error: string };

export async function saveTableInsertCropAction(photo: string, crop: TableInsertCrop): Promise<SaveCropResult> {
  if ((await cookies()).get(ADMIN_COOKIE_NAME)?.value !== ADMIN_PASSWORD) {
    return { ok: false, error: "Admin login required. Reload and log in again." };
  }
  const place = typeof photo === "string" ? tableInsertPlaceForPhoto(photo) : null;
  if (!place) return { ok: false, error: "Unknown photo." };
  if (![crop?.x, crop?.y, crop?.size].every((value) => typeof value === "number" && Number.isFinite(value))) {
    return { ok: false, error: "Invalid crop." };
  }
  const clamped = clampTableInsertCrop(crop, place.width, place.height);
  try {
    await saveTableInsertCrop(place.photo, clamped);
  } catch (error) {
    console.error("Saving a table insert crop failed", error);
    return { ok: false, error: "Couldn't save. Please try again." };
  }
  revalidatePath("/admin/table-inserts");
  return { ok: true, crop: clamped };
}
