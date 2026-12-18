import { describe, expect, it } from "vitest";
import cpus from "../../data/parts/cpus.json";
import motherboards from "../../data/parts/motherboards.json";
import ram from "../../data/parts/ram.json";
import gpus from "../../data/parts/gpus.json";
import psus from "../../data/parts/psus.json";
import cases from "../../data/parts/cases.json";
import coolers from "../../data/parts/coolers.json";
import meta from "../../data/meta.json";
import {
  CATEGORIES,
  FORM_FACTORS,
  MODULARITIES,
  PSU_FORM_FACTORS,
  RAM_TYPES,
  SOCKETS,
} from "@/lib/compat/constants";

type AnyPart = {
  id: string;
  category: string;
  verified: boolean;
  verifiedSource?: string[] | null;
  verifiedAt?: string | null;
  compat: Record<string, unknown>;
};

const all: AnyPart[] = [
  ...(cpus as AnyPart[]),
  ...(motherboards as AnyPart[]),
  ...(ram as AnyPart[]),
  ...(gpus as AnyPart[]),
  ...(psus as AnyPart[]),
  ...(cases as AnyPart[]),
  ...(coolers as AnyPart[]),
];

const byCategory: Record<string, AnyPart[]> = {
  cpu: cpus as AnyPart[],
  motherboard: motherboards as AnyPart[],
  ram: ram as AnyPart[],
  gpu: gpus as AnyPart[],
  psu: psus as AnyPart[],
  case: cases as AnyPart[],
  cooler: coolers as AnyPart[],
};

// Milestone 1 rule-used compat fields.
// Definition of "verified:true": every compat field used by a Milestone 1 rule
// was checked against a manufacturer spec page. A field may be null only when
// the manufacturer does not publish it (rules warn on unknown). Unused fields
// may be null and do not block verified:true.
// CPU power reads maxPowerDrawW ?? tdpW. GPU power reads powerDrawW ?? tdpW.
// At least one of the pair must be non-null when verified.
// Radiator size is only read for AIO coolers; air coolers may leave it null.
const RULE_USED_FIELDS: Record<string, string[]> = {
  cpu: ["socket", "integratedGraphics"],
  motherboard: ["socket", "ramType", "ramSlots", "maxRamGB", "formFactor"],
  ram: ["type", "modules", "capacityPerModuleGB"],
  gpu: ["lengthMm"],
  psu: ["wattageW", "formFactor"],
  case: ["formFactorSupport", "maxGpuLengthMm", "maxCoolerHeightMm", "psuSupport", "radiatorSupportMm"],
  // radiatorSizeMm is only read for AIO coolers; air coolers may leave it null.
  cooler: ["supportedSockets", "heightMm", "tdpRatingW"],
};

function hasAnyNonNull(compat: Record<string, unknown>, fields: string[]): boolean {
  return fields.some((f) => compat[f] !== null && compat[f] !== undefined);
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === "string" && v.trim().length > 0;
}

function hasValidVerifiedSource(v: unknown): v is string[] {
  return Array.isArray(v) && v.length > 0 && v.every((s) => isNonEmptyString(s));
}

export function validateVerifiedPart(p: AnyPart): string[] {
  const errors: string[] = [];
  if (p.verified !== true) return errors;
  if (!hasValidVerifiedSource(p.verifiedSource)) errors.push(`${p.id}: verifiedSource required (non-empty string[])`);
  if (!isNonEmptyString(p.verifiedAt)) errors.push(`${p.id}: verifiedAt required`);
  const required = RULE_USED_FIELDS[p.category] || [];
  for (const field of required) {
    if (!Object.prototype.hasOwnProperty.call(p.compat, field) || p.compat[field] === undefined) {
      errors.push(`${p.id}: missing rule-used field ${field}`);
    } else if (p.compat[field] === null) {
      errors.push(`${p.id}: verified part has null rule-used field ${field}`);
    }
  }
  // Power fallback fields: CPU reads maxPowerDrawW ?? tdpW; GPU reads powerDrawW ?? tdpW.
  if (p.category === "cpu" || p.category === "gpu") {
    const [primary, fallback] = p.category === "cpu" ? ["maxPowerDrawW", "tdpW"] : ["powerDrawW", "tdpW"];
    for (const f of [primary, fallback]) {
      if (!Object.prototype.hasOwnProperty.call(p.compat, f)) errors.push(`${p.id}: missing field ${f}`);
    }
    if (!hasAnyNonNull(p.compat, [primary, fallback])) {
      errors.push(`${p.id}: verified ${p.category} needs ${primary} or ${fallback} (rule-used power)`);
    }
  }
  // Radiator size is optional (air coolers), but must be a positive number when present.
  if (p.category === "cooler") {
    const rad = p.compat.radiatorSizeMm;
    if (rad !== null && rad !== undefined && (typeof rad !== "number" || rad <= 0)) {
      errors.push(`${p.id}: radiatorSizeMm must be a positive number when present`);
    }
  }
  return errors;
}

describe("data validation", () => {
  it("meta has lastUpdated and sources", () => {
    expect(isNonEmptyString((meta as { lastUpdated?: string }).lastUpdated)).toBe(true);
    expect(Array.isArray((meta as { sources?: unknown[] }).sources)).toBe(true);
  });

  it("has unique ids across all parts", () => {
    const ids = all.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("every part has required base fields and known category", () => {
    for (const p of all) {
      expect(isNonEmptyString(p.id)).toBe(true);
      expect(isNonEmptyString((p as { name?: string }).name)).toBe(true);
      expect(isNonEmptyString((p as { brand?: string }).brand)).toBe(true);
      expect((CATEGORIES as readonly string[]).includes(p.category)).toBe(true);
      expect(typeof p.verified).toBe("boolean");
      expect(p.compat && typeof p.compat === "object").toBe(true);
      expect(p).toHaveProperty("verifiedSource");
      expect(p).toHaveProperty("verifiedAt");
    }
  });

  it("file categories match part categories", () => {
    for (const [category, parts] of Object.entries(byCategory)) {
      for (const p of parts) expect(p.category).toBe(category);
    }
  });

  it("uses only valid enum values", () => {
    for (const cpu of byCategory.cpu) {
      const c = cpu.compat as { socket?: unknown };
      expect(c.socket === null || (SOCKETS as readonly unknown[]).includes(c.socket)).toBe(true);
    }
    for (const mb of byCategory.motherboard) {
      const c = mb.compat as { socket?: unknown; ramType?: unknown; formFactor?: unknown };
      expect(c.socket === null || (SOCKETS as readonly unknown[]).includes(c.socket)).toBe(true);
      expect(c.ramType === null || (RAM_TYPES as readonly unknown[]).includes(c.ramType)).toBe(true);
      expect(c.formFactor === null || (FORM_FACTORS as readonly unknown[]).includes(c.formFactor)).toBe(true);
    }
    for (const r of byCategory.ram) {
      const c = r.compat as { type?: unknown };
      expect(c.type === null || (RAM_TYPES as readonly unknown[]).includes(c.type)).toBe(true);
    }
    for (const p of byCategory.psu) {
      const c = p.compat as { formFactor?: unknown; modular?: unknown };
      expect(c.formFactor === null || (PSU_FORM_FACTORS as readonly unknown[]).includes(c.formFactor)).toBe(true);
      expect(c.modular === null || (MODULARITIES as readonly unknown[]).includes(c.modular)).toBe(true);
    }
    for (const cse of byCategory.case) {
      const c = cse.compat as { formFactorSupport?: unknown; psuSupport?: unknown };
      if (c.formFactorSupport !== null) {
        expect(Array.isArray(c.formFactorSupport)).toBe(true);
        for (const f of c.formFactorSupport as unknown[]) expect((FORM_FACTORS as readonly unknown[]).includes(f)).toBe(true);
      }
      if (c.psuSupport !== null) {
        expect(Array.isArray(c.psuSupport)).toBe(true);
        for (const f of c.psuSupport as unknown[]) expect((PSU_FORM_FACTORS as readonly unknown[]).includes(f)).toBe(true);
      }
    }
    for (const cooler of byCategory.cooler) {
      const c = cooler.compat as { supportedSockets?: unknown };
      if (c.supportedSockets !== null) {
        expect(Array.isArray(c.supportedSockets)).toBe(true);
        for (const s of c.supportedSockets as unknown[]) expect((SOCKETS as readonly unknown[]).includes(s)).toBe(true);
      }
    }
  });

  it("verified parts have source/date and no null in rule-used compat fields", () => {
    for (const p of all.filter((x) => x.verified)) {
      expect(validateVerifiedPart(p)).toEqual([]);
    }
  });

  it("rejects verified:true when a rule-used field is null or source/date missing (negative)", () => {
    const bad: AnyPart = {
      id: "cpu-bad-verified",
      category: "cpu",
      verified: true,
      verifiedSource: null,
      verifiedAt: null,
      compat: { socket: "AM5", tdpW: null, maxPowerDrawW: null, integratedGraphics: true },
    };
    const errors = validateVerifiedPart(bad);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((e) => e.includes("verifiedSource"))).toBe(true);
    expect(errors.some((e) => e.includes("maxPowerDrawW or tdpW"))).toBe(true);

    const badEmptySource: AnyPart = {
      ...bad,
      verifiedSource: [],
      verifiedAt: "2026-12-18",
      compat: { socket: "AM5", tdpW: 65, maxPowerDrawW: null, integratedGraphics: true },
    };
    expect(validateVerifiedPart(badEmptySource).some((e) => e.includes("verifiedSource"))).toBe(true);
  });

  it("keeps Milestone 1 price fields present (prices hidden/null for now)", () => {
    for (const p of all) {
      expect(p).toHaveProperty("price");
      expect(p).toHaveProperty("currency");
      expect(p).toHaveProperty("priceUpdatedAt");
    }
  });
});
