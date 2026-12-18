import type { BuildSelection, Part, PartsData } from "@/types/parts";
import cpus from "../../../data/parts/cpus.json";
import motherboards from "../../../data/parts/motherboards.json";
import ram from "../../../data/parts/ram.json";
import gpus from "../../../data/parts/gpus.json";
import psus from "../../../data/parts/psus.json";
import cases from "../../../data/parts/cases.json";
import coolers from "../../../data/parts/coolers.json";

export const partsData: PartsData = {
  cpus: cpus as PartsData["cpus"],
  motherboards: motherboards as PartsData["motherboards"],
  ram: ram as PartsData["ram"],
  gpus: gpus as PartsData["gpus"],
  psus: psus as PartsData["psus"],
  cases: cases as PartsData["cases"],
  coolers: coolers as PartsData["coolers"],
};

export function getPartById<T extends Part>(list: T[], id: string | undefined): T | undefined {
  if (!id) return undefined;
  return list.find((p) => p.id === id);
}

export function resolveBuild(selection: BuildSelection) {
  return {
    cpu: getPartById(partsData.cpus, selection.cpu),
    motherboard: getPartById(partsData.motherboards, selection.motherboard),
    ram: getPartById(partsData.ram, selection.ram),
    gpu: getPartById(partsData.gpus, selection.gpu),
    psu: getPartById(partsData.psus, selection.psu),
    case: getPartById(partsData.cases, selection.case),
    cooler: getPartById(partsData.coolers, selection.cooler),
  };
}

export function allParts(): Part[] {
  return [
    ...partsData.cpus,
    ...partsData.motherboards,
    ...partsData.ram,
    ...partsData.gpus,
    ...partsData.psus,
    ...partsData.cases,
    ...partsData.coolers,
  ];
}
