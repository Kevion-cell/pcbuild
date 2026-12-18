import { describe, expect, it } from "vitest";
import { partsData } from "@/lib/loadParts";
import {
  checkBuild,
  checkCoolerHeight,
  checkCpuCoolerRating,
  checkCpuSocket,
  checkGpuLength,
  checkIntegratedGraphics,
  checkMotherboardFormFactor,
  checkPsuFormFactor,
  checkPsuWattage,
  checkRadiator,
  checkRamCapacity,
  checkRamSlots,
  checkRamType,
  estimatePowerDraw,
} from "@/lib/compat/check";

function byId<T extends { id: string }>(list: T[], id: string): T {
  const part = list.find((p) => p.id === id);
  if (!part) throw new Error(`missing test part ${id}`);
  return part;
}

const cpuA = byId(partsData.cpus, "cpu-intel-core-i5-12400");
const cpuB = byId(partsData.cpus, "cpu-amd-ryzen-5-7600");
const mbA = byId(partsData.motherboards, "mb-msi-pro-b760m-p-ddr4");
const mbB = byId(partsData.motherboards, "mb-msi-pro-b650m-a-wifi");
const ramA = byId(partsData.ram, "ram-kingston-fury-beast-ddr4-16gb-kf432c16bbk2-16");
const ramB = byId(partsData.ram, "ram-kingston-fury-beast-ddr5-32gb-kf560c36bbe2k2-32");
const gpuA = byId(partsData.gpus, "gpu-gigabyte-rtx-4070-windforce-oc-12g");
const gpuB = byId(partsData.gpus, "gpu-gigabyte-rtx-4060-windforce-oc-8g");
const psu = byId(partsData.psus, "psu-corsair-rm750e");
const pcCase = byId(partsData.cases, "case-fractal-pop-air-black-solid");
const cooler = byId(partsData.coolers, "cooler-deepcool-ak400");

const buildA = {
  cpu: cpuA,
  motherboard: mbA,
  ram: ramA,
  gpu: gpuA,
  psu,
  case: pcCase,
  cooler,
};
const buildB = {
  cpu: cpuB,
  motherboard: mbB,
  ram: ramB,
  gpu: gpuB,
  psu,
  case: pcCase,
  cooler,
};

describe("demo builds", () => {
  it.each([
    ["Build A", buildA],
    ["Build B", buildB],
  ])("%s has no failures or warnings", (_label, build) => {
    const results = checkBuild(build);
    const problems = results.filter((r) => r.status === "fail" || r.status === "warning");
    expect(problems).toEqual([]);
  });

  it("skips the iGPU and radiator rules when a GPU is selected and the cooler is air", () => {
    const results = checkBuild(buildA);
    expect(results.find((r) => r.rule === "cpu-integrated-graphics")?.status).toBe("skipped");
    expect(results.find((r) => r.rule === "cooler-case-radiator")?.status).toBe("skipped");
  });

  it("returns skipped rules for an empty build instead of crashing", () => {
    const results = checkBuild({});
    expect(results).toHaveLength(12);
    expect(results.every((r) => r.status === "skipped")).toBe(true);
    expect(results.every((r) => r.confidence === "n/a")).toBe(true);
  });
});

describe("power estimate", () => {
  it("estimates Build A from max CPU power and GPU board power", () => {
    const est = estimatePowerDraw(cpuA, gpuA);
    expect(est.watts).toBe(117 + 200 + 75);
    expect(est.recommendedW).toBeCloseTo(392 * 1.3);
    expect(est.basedOnTdp).toEqual([]);
  });

  it("estimates Build B from CPU TDP and flags the TDP fallback", () => {
    const est = estimatePowerDraw(cpuB, gpuB);
    expect(est.watts).toBe(65 + 115 + 75);
    expect(est.recommendedW).toBeCloseTo(255 * 1.3);
    expect(est.basedOnTdp).toEqual([cpuB.name]);
  });

  it("passes the 750 W PSU for both builds", () => {
    expect(checkPsuWattage(psu, cpuA, gpuA).status).toBe("pass");
    expect(checkPsuWattage(psu, cpuB, gpuB).status).toBe("pass");
    expect(checkPsuWattage(psu, cpuB, gpuB).reason).toContain("based on TDP");
  });

  it("warns when the PSU covers the estimate but not the headroom", () => {
    const tight = { ...psu, compat: { ...psu.compat, wattageW: 400 } };
    expect(checkPsuWattage(tight, cpuA, gpuA).status).toBe("warning");
  });

  it("fails when the PSU is below the raw estimate", () => {
    const weak = { ...psu, compat: { ...psu.compat, wattageW: 300 } };
    expect(checkPsuWattage(weak, cpuA, gpuA).status).toBe("fail");
  });
});

describe("mismatches fail", () => {
  it("CPU socket versus motherboard", () => {
    expect(checkCpuSocket(cpuA, mbB).status).toBe("fail");
    expect(checkCpuSocket(cpuB, mbA).status).toBe("fail");
  });

  it("RAM type versus motherboard", () => {
    expect(checkRamType(ramA, mbB).status).toBe("fail");
  });

  it("too many RAM modules for the slots", () => {
    const fiveModules = { ...ramA, compat: { ...ramA.compat, modules: 5 } };
    expect(checkRamSlots(fiveModules, mbA).status).toBe("fail");
  });

  it("RAM total above the motherboard maximum", () => {
    const huge = { ...ramA, compat: { ...ramA.compat, capacityPerModuleGB: 128 } };
    expect(checkRamCapacity(huge, mbA).status).toBe("fail");
  });

  it("GPU longer than the case limit", () => {
    const smallCase = { ...pcCase, compat: { ...pcCase.compat, maxGpuLengthMm: 200 } };
    expect(checkGpuLength(gpuA, smallCase).status).toBe("fail");
  });

  it("cooler taller than the case limit", () => {
    const shortCase = { ...pcCase, compat: { ...pcCase.compat, maxCoolerHeightMm: 150 } };
    expect(checkCoolerHeight(cooler, shortCase).status).toBe("fail");
  });

  it("motherboard form factor not supported by the case", () => {
    const atxOnly = { ...pcCase, compat: { ...pcCase.compat, formFactorSupport: ["ATX" as const] } };
    expect(checkMotherboardFormFactor(mbA, atxOnly).status).toBe("fail");
  });

  it("PSU form factor not supported by the case", () => {
    const sfxOnly = { ...pcCase, compat: { ...pcCase.compat, psuSupport: ["SFX" as const] } };
    expect(checkPsuFormFactor(psu, sfxOnly).status).toBe("fail");
  });
});

describe("unknown values warn, never fail", () => {
  it("unknown CPU socket", () => {
    const unknown = { ...cpuA, compat: { ...cpuA.compat, socket: null } };
    const r = checkCpuSocket(unknown, mbA);
    expect(r.status).toBe("warning");
    expect(r.reason).toContain("unknown");
  });

  it("unknown GPU length or case clearance", () => {
    const unknown = { ...gpuA, compat: { ...gpuA.compat, lengthMm: null } };
    expect(checkGpuLength(unknown, pcCase).status).toBe("warning");
  });

  it("unknown cooler rating", () => {
    const unknown = { ...cooler, compat: { ...cooler.compat, tdpRatingW: null } };
    expect(checkCpuCoolerRating(cpuA, unknown).status).toBe("warning");
  });

  it("CPU above the cooler rating is a warning, not a fail", () => {
    const small = { ...cooler, compat: { ...cooler.compat, tdpRatingW: 100 } };
    const r = checkCpuCoolerRating(cpuA, small);
    expect(r.status).toBe("warning");
    expect(r.reason).toContain("may run hot");
  });

  it("unknown radiator support on the case", () => {
    const aio = { ...cooler, compat: { ...cooler.compat, radiatorSizeMm: 240 } };
    const unknownCase = { ...pcCase, compat: { ...pcCase.compat, radiatorSupportMm: null } };
    expect(checkRadiator(aio, unknownCase).status).toBe("warning");
  });
});

describe("integrated graphics", () => {
  it("passes with integrated graphics and no GPU", () => {
    expect(checkIntegratedGraphics(cpuA, undefined).status).toBe("pass");
  });

  it("warns when graphics is unknown and no GPU is selected", () => {
    const unknown = { ...cpuA, compat: { ...cpuA.compat, integratedGraphics: null } };
    expect(checkIntegratedGraphics(unknown, undefined).status).toBe("warning");
  });

  it("warns when there is no iGPU and no GPU", () => {
    const noIgpu = { ...cpuA, compat: { ...cpuA.compat, integratedGraphics: false } };
    expect(checkIntegratedGraphics(noIgpu, undefined).status).toBe("warning");
  });
});

describe("radiator support", () => {
  it("passes a supported AIO size and fails an unsupported one", () => {
    const aio240 = { ...cooler, compat: { ...cooler.compat, radiatorSizeMm: 240 } };
    const aio360 = { ...cooler, compat: { ...cooler.compat, radiatorSizeMm: 360 } };
    expect(checkRadiator(aio240, pcCase).status).toBe("pass");
    expect(checkRadiator(aio360, pcCase).status).toBe("fail");
  });
});
