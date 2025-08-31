import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Generate EVE Image Server URL for types/items
 * Based on https://developers.eveonline.com/docs/services/image-server/
 */
export function getEveImageUrl(
  category: "alliances" | "characters" | "corporations" | "types",
  id: number,
  variation: string = "icon",
  size: number = 64,
  tenant: "tranquility" | "singularity" = "tranquility"
): string {
  const baseUrl = "https://images.evetech.net";
  const params = new URLSearchParams();

  if (size && size !== 64) {
    params.append("size", size.toString());
  }

  if (tenant !== "tranquility") {
    params.append("tenant", tenant);
  }

  const queryString = params.toString();
  return `${baseUrl}/${category}/${id}/${variation}${
    queryString ? `?${queryString}` : ""
  }`;
}

/**
 * Get icon URL for EVE types/items
 */
export function getTypeIconUrl(typeId: number, size: number = 32): string {
  return getEveImageUrl("types", typeId, "icon", size);
}

/**
 * Get render URL for EVE types/items (3D render)
 */
export function getTypeRenderUrl(typeId: number, size: number = 64): string {
  return getEveImageUrl("types", typeId, "render", size);
}

/**
 * Get local icon filename from iconId using processed icon mappings
 */
export async function getLocalIconFilename(
  iconId: number
): Promise<string | null> {
  try {
    const response = await fetch("/data/icon-mappings.json");
    const iconMappings = await response.json();
    const iconInfo = iconMappings[iconId.toString()];
    return iconInfo?.filename || null;
  } catch (error) {
    console.error("Error loading icon mappings:", error);
    return null;
  }
}

/**
 * Get local icon URL from public/images directory
 */
export function getLocalIconUrl(filename: string): string {
  return `/images/${filename}`;
}
