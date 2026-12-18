import type { CompatResult, Confidence } from "./types";
import type { Part } from "@/types/parts";

export function confidenceFor(parts: Array<Part | undefined>): Confidence {
  const present = parts.filter((p): p is Part => !!p);
  if (present.length === 0) return "n/a";
  return present.every((p) => p.verified) ? "verified" : "unverified";
}

export function idsOf(parts: Array<Part | undefined>): string[] {
  return parts.filter((p): p is Part => !!p).map((p) => p.id);
}

export function skipped(rule: string, reason: string, parts: Array<Part | undefined> = []): CompatResult {
  return { status: "skipped", rule, reason, confidence: confidenceFor(parts), involvedIds: idsOf(parts) };
}
