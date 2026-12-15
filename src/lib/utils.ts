import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function joinPaths(...segments: string[]): string {
  return segments.filter(Boolean).join("/").replace(/\/+/g, "/");
}
