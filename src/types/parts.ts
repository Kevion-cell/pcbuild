export type Socket = "AM4" | "AM5" | "LGA1700";
export type RamType = "DDR4" | "DDR5";
export type FormFactor = "ATX" | "Micro-ATX" | "Mini-ITX";
export type PsuFormFactor = "ATX" | "SFX";
export type Modular = "full" | "semi" | "no";
export type Category =
  | "cpu"
  | "motherboard"
  | "ram"
  | "gpu"
  | "psu"
  | "case"
  | "cooler";

export interface BasePart {
  id: string;
  name: string;
  brand: string;
  category: Category;
  price: number | null;
  currency: string | null;
  priceUpdatedAt: string | null;
  imageUrl: string | null;
  source: string;
  verified: boolean;
  /** Manufacturer spec page URL(s) used for verification. At least one required when verified:true. */
  verifiedSource: string[] | null;
  verifiedAt: string | null;
}

export interface CpuCompat {
  socket: Socket | null;
  tdpW: number | null;
  maxPowerDrawW: number | null;
  integratedGraphics: boolean | null;
}

export interface MotherboardCompat {
  socket: Socket | null;
  chipset: string | null;
  ramType: RamType | null;
  ramSlots: number | null;
  maxRamGB: number | null;
  formFactor: FormFactor | null;
  biosWarning: string | null;
}

export interface RamCompat {
  type: RamType | null;
  speedMt: number | null;
  modules: number | null;
  capacityPerModuleGB: number | null;
}

export interface GpuCompat {
  lengthMm: number | null;
  tdpW: number | null;
  powerDrawW: number | null;
  powerConnectors: string[] | null;
}

export interface PsuCompat {
  wattageW: number | null;
  efficiency: string | null;
  modular: Modular | null;
  formFactor: PsuFormFactor | null;
  availableConnectors: {
    pcie8pin: number | null;
    cpu8pin: number | null;
  } | null;
}

export interface CaseCompat {
  formFactorSupport: FormFactor[] | null;
  maxGpuLengthMm: number | null;
  maxCoolerHeightMm: number | null;
  psuSupport: PsuFormFactor[] | null;
  radiatorSupportMm: number[] | null;
}

export interface CoolerCompat {
  supportedSockets: Socket[] | null;
  heightMm: number | null;
  radiatorSizeMm: number | null;
  tdpRatingW: number | null;
}

export interface CpuPart extends BasePart {
  category: "cpu";
  compat: CpuCompat;
}
export interface MotherboardPart extends BasePart {
  category: "motherboard";
  compat: MotherboardCompat;
}
export interface RamPart extends BasePart {
  category: "ram";
  compat: RamCompat;
}
export interface GpuPart extends BasePart {
  category: "gpu";
  compat: GpuCompat;
}
export interface PsuPart extends BasePart {
  category: "psu";
  compat: PsuCompat;
}
export interface CasePart extends BasePart {
  category: "case";
  compat: CaseCompat;
}
export interface CoolerPart extends BasePart {
  category: "cooler";
  compat: CoolerCompat;
}

export type Part =
  | CpuPart
  | MotherboardPart
  | RamPart
  | GpuPart
  | PsuPart
  | CasePart
  | CoolerPart;

export type PartByCategory = {
  cpu: CpuPart;
  motherboard: MotherboardPart;
  ram: RamPart;
  gpu: GpuPart;
  psu: PsuPart;
  case: CasePart;
  cooler: CoolerPart;
};

export interface BuildSelection {
  cpu?: string;
  motherboard?: string;
  ram?: string;
  gpu?: string;
  psu?: string;
  case?: string;
  cooler?: string;
}

export interface PartsData {
  cpus: CpuPart[];
  motherboards: MotherboardPart[];
  ram: RamPart[];
  gpus: GpuPart[];
  psus: PsuPart[];
  cases: CasePart[];
  coolers: CoolerPart[];
}
