// Pure compatibility rules. No Next.js, browser or data imports.
//
// Every rule follows the same policy:
// - a missing part means the rule is skipped
// - an unknown (null) compatibility field means a warning, never a guess
// - a real mismatch or over-limit value is a fail
// - the confidence is "unverified" when any involved part is not verified

import type {
  CasePart,
  CoolerPart,
  CpuPart,
  GpuPart,
  MotherboardPart,
  Part,
  PsuPart,
  RamPart,
} from "@/types/parts";
import { PSU_BASE_WATTAGE_W, PSU_HEADROOM_MULTIPLIER } from "./constants";
import type { CheckStatus, CompatResult } from "./types";
import { confidenceFor, idsOf, skipped } from "./util";

export interface BuildParts {
  cpu?: CpuPart;
  motherboard?: MotherboardPart;
  ram?: RamPart;
  gpu?: GpuPart;
  psu?: PsuPart;
  case?: CasePart;
  cooler?: CoolerPart;
}

type PartList = Array<Part | undefined>;

function result(status: CheckStatus, rule: string, reason: string, parts: PartList): CompatResult {
  return { status, rule, reason, confidence: confidenceFor(parts), involvedIds: idsOf(parts) };
}

function namesOf(parts: PartList): string {
  return parts
    .filter((p): p is Part => !!p)
    .map((p) => p.name)
    .join(" and ");
}

// CPU socket versus motherboard socket.

export function checkCpuSocket(cpu?: CpuPart, motherboard?: MotherboardPart): CompatResult {
  const rule = "cpu-motherboard-socket";
  const parts = [cpu, motherboard];
  if (!cpu || !motherboard) return skipped(rule, "Select a CPU and a motherboard.", parts);

  const cpuSocket = cpu.compat.socket;
  const mbSocket = motherboard.compat.socket;
  if (cpuSocket === null || mbSocket === null) {
    return result("warning", rule, `Socket is unknown for ${namesOf(parts)}, so the CPU fit cannot be confirmed.`, parts);
  }
  if (cpuSocket !== mbSocket) {
    return result("fail", rule, `${cpu.name} uses ${cpuSocket}, but ${motherboard.name} is ${mbSocket}.`, parts);
  }
  return result("pass", rule, `Both use socket ${cpuSocket}.`, parts);
}

// RAM type versus motherboard memory type.

export function checkRamType(ram?: RamPart, motherboard?: MotherboardPart): CompatResult {
  const rule = "ram-motherboard-type";
  const parts = [ram, motherboard];
  if (!ram || !motherboard) return skipped(rule, "Select RAM and a motherboard.", parts);

  if (ram.compat.type === null || motherboard.compat.ramType === null) {
    return result("warning", rule, `Memory type is unknown for ${namesOf(parts)}, so RAM compatibility cannot be confirmed.`, parts);
  }
  if (ram.compat.type !== motherboard.compat.ramType) {
    return result("fail", rule, `This is ${ram.compat.type} RAM, but ${motherboard.name} takes ${motherboard.compat.ramType}.`, parts);
  }
  return result("pass", rule, `Both use ${ram.compat.type}.`, parts);
}

// RAM module count versus motherboard slots.

export function checkRamSlots(ram?: RamPart, motherboard?: MotherboardPart): CompatResult {
  const rule = "ram-motherboard-slots";
  const parts = [ram, motherboard];
  if (!ram || !motherboard) return skipped(rule, "Select RAM and a motherboard.", parts);

  const modules = ram.compat.modules;
  const slots = motherboard.compat.ramSlots;
  if (modules === null || slots === null) {
    return result("warning", rule, `Module count or memory slot count is unknown for ${namesOf(parts)}.`, parts);
  }
  if (modules > slots) {
    return result("fail", rule, `This RAM kit has ${modules} modules, but ${motherboard.name} has ${slots} slots.`, parts);
  }
  return result("pass", rule, `Uses ${modules} of ${slots} memory slots.`, parts);
}

// Total RAM capacity versus motherboard maximum.

export function checkRamCapacity(ram?: RamPart, motherboard?: MotherboardPart): CompatResult {
  const rule = "ram-motherboard-capacity";
  const parts = [ram, motherboard];
  if (!ram || !motherboard) return skipped(rule, "Select RAM and a motherboard.", parts);

  const modules = ram.compat.modules;
  const perModule = ram.compat.capacityPerModuleGB;
  const max = motherboard.compat.maxRamGB;
  if (modules === null || perModule === null || max === null) {
    return result("warning", rule, `RAM capacity or the motherboard maximum is unknown for ${namesOf(parts)}.`, parts);
  }
  const total = modules * perModule;
  if (total > max) {
    return result("fail", rule, `This kit totals ${total} GB, above the ${max} GB maximum of ${motherboard.name}.`, parts);
  }
  return result("pass", rule, `This kit totals ${total} GB, within the ${max} GB maximum.`, parts);
}

// GPU length versus case clearance.

export function checkGpuLength(gpu?: GpuPart, casePart?: CasePart): CompatResult {
  const rule = "gpu-case-length";
  const parts = [gpu, casePart];
  if (!gpu) return skipped(rule, "Select a GPU.", parts);
  if (!casePart) return skipped(rule, "Select a case.", parts);

  const length = gpu.compat.lengthMm;
  const max = casePart.compat.maxGpuLengthMm;
  if (length === null || max === null) {
    return result("warning", rule, `GPU length or case GPU clearance is unknown for ${namesOf(parts)}.`, parts);
  }
  if (length > max) {
    return result("fail", rule, `${gpu.name} is ${length} mm long, over the ${max} mm limit of ${casePart.name}.`, parts);
  }
  return result("pass", rule, `${gpu.name} is ${length} mm long, with ${max - length} mm to spare in ${casePart.name}.`, parts);
}

// Cooler height versus case clearance.

export function checkCoolerHeight(cooler?: CoolerPart, casePart?: CasePart): CompatResult {
  const rule = "cooler-case-height";
  const parts = [cooler, casePart];
  if (!cooler) return skipped(rule, "Select a cooler.", parts);
  if (!casePart) return skipped(rule, "Select a case.", parts);

  const height = cooler.compat.heightMm;
  const max = casePart.compat.maxCoolerHeightMm;
  if (height === null || max === null) {
    return result("warning", rule, `Cooler height or case cooler clearance is unknown for ${namesOf(parts)}.`, parts);
  }
  if (height > max) {
    return result("fail", rule, `${cooler.name} is ${height} mm tall, over the ${max} mm limit of ${casePart.name}.`, parts);
  }
  return result("pass", rule, `${cooler.name} is ${height} mm tall, with ${max - height} mm to spare in ${casePart.name}.`, parts);
}

// Motherboard form factor versus case support.

export function checkMotherboardFormFactor(motherboard?: MotherboardPart, casePart?: CasePart): CompatResult {
  const rule = "motherboard-case-form-factor";
  const parts = [motherboard, casePart];
  if (!motherboard || !casePart) return skipped(rule, "Select a motherboard and a case.", parts);

  const formFactor = motherboard.compat.formFactor;
  const supported = casePart.compat.formFactorSupport;
  if (formFactor === null || supported === null) {
    return result("warning", rule, `Motherboard form factor or case support is unknown for ${namesOf(parts)}.`, parts);
  }
  if (!supported.includes(formFactor)) {
    return result("fail", rule, `${casePart.name} does not list support for ${formFactor} motherboards (supports ${supported.join(", ")}).`, parts);
  }
  return result("pass", rule, `${casePart.name} supports ${formFactor}.`, parts);
}

// PSU form factor versus case support.

export function checkPsuFormFactor(psu?: PsuPart, casePart?: CasePart): CompatResult {
  const rule = "psu-case-form-factor";
  const parts = [psu, casePart];
  if (!psu || !casePart) return skipped(rule, "Select a power supply and a case.", parts);

  const formFactor = psu.compat.formFactor;
  const supported = casePart.compat.psuSupport;
  if (formFactor === null || supported === null) {
    return result("warning", rule, `PSU form factor or case PSU support is unknown for ${namesOf(parts)}.`, parts);
  }
  if (!supported.includes(formFactor)) {
    return result("fail", rule, `${casePart.name} does not list support for ${formFactor} power supplies (supports ${supported.join(", ")}).`, parts);
  }
  return result("pass", rule, `${casePart.name} supports ${formFactor} power supplies.`, parts);
}

// Rough power estimate: CPU draw + GPU draw + base buffer.

export interface PowerEstimate {
  /** Estimated sustained draw in watts. */
  watts: number;
  /** Estimated draw with headroom applied. */
  recommendedW: number;
  /** Parts whose number came from TDP instead of a published max draw. */
  basedOnTdp: string[];
  /** Parts with no usable power number. */
  unknownPower: string[];
}

export function estimatePowerDraw(cpu?: CpuPart, gpu?: GpuPart): PowerEstimate {
  let watts = PSU_BASE_WATTAGE_W;
  const basedOnTdp: string[] = [];
  const unknownPower: string[] = [];

  if (cpu) {
    const draw = cpu.compat.maxPowerDrawW ?? cpu.compat.tdpW;
    if (draw === null) {
      unknownPower.push(cpu.name);
    } else {
      watts += draw;
      if (cpu.compat.maxPowerDrawW === null) basedOnTdp.push(cpu.name);
    }
  }

  if (gpu) {
    const draw = gpu.compat.powerDrawW ?? gpu.compat.tdpW;
    if (draw === null) {
      unknownPower.push(gpu.name);
    } else {
      watts += draw;
      if (gpu.compat.powerDrawW === null) basedOnTdp.push(gpu.name);
    }
  }

  return {
    watts,
    recommendedW: watts * PSU_HEADROOM_MULTIPLIER,
    basedOnTdp,
    unknownPower,
  };
}

// PSU wattage versus the power estimate.

export function checkPsuWattage(psu?: PsuPart, cpu?: CpuPart, gpu?: GpuPart): CompatResult {
  const rule = "psu-wattage";
  const parts = [psu, cpu, gpu];
  if (!psu) return skipped(rule, "Select a power supply.", parts);
  if (!cpu) return skipped(rule, "Select a CPU to estimate power draw.", parts);

  const estimate = estimatePowerDraw(cpu, gpu);
  const watts = Math.round(estimate.watts);
  const recommended = Math.round(estimate.recommendedW);
  const tdpNote = estimate.basedOnTdp.length
    ? ` ${estimate.basedOnTdp.join(" and ")} power is based on TDP, actual draw may be higher.`
    : "";
  const unknownNote = estimate.unknownPower.length
    ? ` Power draw is unknown for ${estimate.unknownPower.join(" and ")}, so the estimate may be too low.`
    : "";

  if (psu.compat.wattageW === null) {
    return result("warning", rule, `PSU wattage is unknown. Estimated draw is about ${watts} W (recommended ${recommended} W).${tdpNote}${unknownNote}`, parts);
  }
  if (estimate.unknownPower.length > 0) {
    return result("warning", rule, `Estimated draw is about ${watts} W and ${psu.name} is ${psu.compat.wattageW} W, but part of the draw is unknown.${tdpNote}`, parts);
  }
  if (psu.compat.wattageW < estimate.watts) {
    return result("fail", rule, `Estimated draw is ${watts} W, but ${psu.name} is only ${psu.compat.wattageW} W.`, parts);
  }
  if (psu.compat.wattageW < estimate.recommendedW) {
    return result("warning", rule, `${psu.name} (${psu.compat.wattageW} W) covers the ${watts} W estimate but is below the ${recommended} W recommendation for headroom.${tdpNote}`, parts);
  }
  return result("pass", rule, `${psu.name} (${psu.compat.wattageW} W) covers the ${watts} W estimate with headroom (recommended ${recommended} W).${tdpNote}`, parts);
}

// CPU power versus cooler rating. Never a hard fail: cooling is a warning.

export function checkCpuCoolerRating(cpu?: CpuPart, cooler?: CoolerPart): CompatResult {
  const rule = "cpu-cooler-rating";
  const parts = [cpu, cooler];
  if (!cpu || !cooler) return skipped(rule, "Select a CPU and a cooler.", parts);

  const cpuPower = cpu.compat.maxPowerDrawW ?? cpu.compat.tdpW;
  const rating = cooler.compat.tdpRatingW;
  if (cpuPower === null || rating === null) {
    return result("warning", rule, `CPU power or cooler rating is unknown for ${namesOf(parts)}.`, parts);
  }
  if (cpuPower > rating) {
    return result("warning", rule, `${cpu.name} can draw about ${cpuPower} W, above the ${rating} W rating of ${cooler.name}. It may run hot or throttle.`, parts);
  }
  return result("pass", rule, `${cpu.name} can draw about ${cpuPower} W, within the ${rating} W rating of ${cooler.name}.`, parts);
}

// Integrated graphics viability when no GPU is selected.

export function checkIntegratedGraphics(cpu?: CpuPart, gpu?: GpuPart): CompatResult {
  const rule = "cpu-integrated-graphics";
  const parts = [cpu, gpu];
  if (!cpu) return skipped(rule, "Select a CPU.", parts);
  if (gpu) return skipped(rule, "A dedicated GPU is selected, so integrated graphics is not required.", parts);

  if (cpu.compat.integratedGraphics === true) {
    return result("pass", rule, `${cpu.name} has integrated graphics, so it can drive a display without a GPU.`, parts);
  }
  if (cpu.compat.integratedGraphics === false) {
    return result("warning", rule, `${cpu.name} has no integrated graphics and no GPU is selected, so there is no display output.`, parts);
  }
  return result("warning", rule, `Integrated graphics is unknown for ${cpu.name}.`, parts);
}

// AIO radiator size versus case radiator support.

export function checkRadiator(cooler?: CoolerPart, casePart?: CasePart): CompatResult {
  const rule = "cooler-case-radiator";
  const parts = [cooler, casePart];
  if (!cooler) return skipped(rule, "Select a cooler.", parts);
  if (!casePart) return skipped(rule, "Select a case.", parts);

  const radiator = cooler.compat.radiatorSizeMm;
  if (radiator === null) {
    return skipped(rule, "No radiator size (air cooler, or not published). The radiator check does not apply.", parts);
  }
  const supported = casePart.compat.radiatorSupportMm;
  if (supported === null) {
    return result("warning", rule, `Case radiator support is unknown for ${casePart.name}.`, parts);
  }
  if (!supported.includes(radiator)) {
    return result("fail", rule, `${casePart.name} does not list support for a ${radiator} mm radiator (supports ${supported.join(", ")} mm).`, parts);
  }
  return result("pass", rule, `${casePart.name} supports a ${radiator} mm radiator.`, parts);
}

/** Runs every Milestone 1 rule once. */
export function checkBuild(parts: BuildParts): CompatResult[] {
  return [
    checkCpuSocket(parts.cpu, parts.motherboard),
    checkRamType(parts.ram, parts.motherboard),
    checkRamSlots(parts.ram, parts.motherboard),
    checkRamCapacity(parts.ram, parts.motherboard),
    checkGpuLength(parts.gpu, parts.case),
    checkCoolerHeight(parts.cooler, parts.case),
    checkMotherboardFormFactor(parts.motherboard, parts.case),
    checkPsuFormFactor(parts.psu, parts.case),
    checkPsuWattage(parts.psu, parts.cpu, parts.gpu),
    checkCpuCoolerRating(parts.cpu, parts.cooler),
    checkIntegratedGraphics(parts.cpu, parts.gpu),
    checkRadiator(parts.cooler, parts.case),
  ];
}
