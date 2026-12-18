// Seeds the Milestone 1 parts subset.
//
// Raw dataset files in data/raw/ (docyx/pc-part-dataset, MIT) are gitignored.
// They are only ever used here for non-compatibility metadata (names). Every
// compatibility field below is hand-curated from manufacturer spec pages and
// is never copied from the raw dataset.
//
// Usage: node scripts/seed-subset.mjs

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const LAST_UPDATED = "2026-12-18";
const VERIFIED_AT = "2026-12-18";

const RAW_FILES = {
  cpu: "cpu.json",
  motherboard: "motherboard.json",
  ram: "memory.json",
  gpu: "video-card.json",
  psu: "power-supply.json",
  case: "case.json",
  cooler: "cpu-cooler.json",
};

const SOURCES = {
  intel: "https://www.intel.com/content/www/us/en/products/sku/134586/intel-core-i512400-processor-18m-cache-up-to-4-40-ghz/specifications.html",
  amd: "https://www.amd.com/en/products/processors/desktops/ryzen/7000-series/amd-ryzen-5-7600.html",
  msiB760: "https://www.msi.com/Motherboard/PRO-B760M-P-DDR4/Specification",
  msiB650: "https://www.msi.com/Motherboard/PRO-B650M-A-WIFI/Specification",
  kingstonDdr4: "https://www.kingston.com/en/memory/search?partid=KF432C16BBK2%2F16",
  kingstonDdr5: "https://www.kingston.com/en/memory/search?partid=KF560C36BBE2K2%2F32",
  gigabyte4070: "https://www.gigabyte.com/Graphics-Card/GV-N4070WF3OC-12GD-rev-10/sp",
  gigabyte4060: "https://www.gigabyte.com/Graphics-Card/GV-N4060WF2OC-8GD/sp",
  nvidia4070: "https://www.nvidia.com/en-us/geforce/graphics-cards/40-series/rtx-4070-family/",
  nvidia4060: "https://www.nvidia.com/en-us/geforce/graphics-cards/40-series/rtx-4060-4060ti/",
  corsair: "https://www.corsair.com/us/en/p/psu/cp-9020262-na/rme-series-rm750e-fully-modular-low-noise-atx-power-supply-cp-9020262-na",
  fractal: "https://www.fractal-design.com/products/cases/pop/pop-air/black-solid/",
  deepcool: "https://www.deepcool.com/products/Cooling/AirCoolers/AK400-CPU-Cooler/2021/14125.shtml",
  amd5600x: "https://www.amd.com/en/products/processors/desktops/ryzen/5000-series/amd-ryzen-5-5600x.html",
  amd7800x3d: "https://www.amd.com/en/products/processors/desktops/ryzen/7000-series/amd-ryzen-7-7800x3d.html",
  asusB550: "https://www.asus.com/motherboards-components/motherboards/prime/prime-b550m-a/techspec/",
  msiB650Tomahawk: "https://www.msi.com/Motherboard/MAG-B650-TOMAHAWK-WIFI/Specification",
  corsairRm850: "https://www.corsair.com/us/en/p/psu/cp-9020263-na/rme-series-rm850e-fully-modular-low-noise-atx-power-supply-cp-9020263-na",
  nzxtH5: "https://nzxt.com/product/h5-flow",
  kingstonDdr5_6000_16: "https://www.kingston.com/en/memory/search?partid=KF560C36BBEK2-16",
  kingstonDdr5_5600_16: "https://www.kingston.com/en/memory/search?partid=KF556C36BBEK2-16",
  kingstonDdr4_32: "https://www.kingston.com/en/memory/search?partid=KF432C16BB1K2%2F32",
  msi4070Ventus: "https://de.msi.com/Graphics-Card/GeForce-RTX-4070-VENTUS-3X-E-12G-OC/Specification",
  coolermaster212: "https://www.coolermaster.com/en-global/products/hyper-212-black-edition/",
  amd7700x: "https://www.amd.com/en/products/processors/desktops/ryzen/7000-series/amd-ryzen-7-7700x.html",
  msiB760mA: "https://www.msi.com/Motherboard/PRO-B760M-A-WIFI-DDR4/Specification",
  msi4060Ventus: "https://www.msi.com/Graphics-Card/GeForce-RTX-4060-VENTUS-2X-BLACK-8G-OC/Specification",
  corsairRm1000: "https://www.corsair.com/us/en/p/psu/cp-9020264-na/rme-series-rm1000e-fully-modular-low-noise-atx-power-supply-cp-9020264-na",
  fractalPopMini: "https://www.fractal-design.com/products/cases/pop/pop-mini-air/black-solid/",
  nzxtH7: "https://nzxt.com/product/h7-flow",
  thermalrightPa120se: "https://www.thermalright.com/product/peerless-assassin-120-se/",
};

const CURATED = "hand-curated; manufacturer spec";

function part(fields) {
  return {
    price: null,
    currency: null,
    priceUpdatedAt: null,
    imageUrl: null,
    ...fields,
  };
}

const verified = [
  part({
    id: "cpu-intel-core-i5-12400",
    name: "Intel Core i5-12400",
    brand: "Intel",
    category: "cpu",
    source: CURATED,
    verified: true,
    verifiedSource: [SOURCES.intel],
    verifiedAt: VERIFIED_AT,
    compat: { socket: "LGA1700", tdpW: 65, maxPowerDrawW: 117, integratedGraphics: true },
  }),
  part({
    id: "cpu-amd-ryzen-5-7600",
    name: "AMD Ryzen 5 7600",
    brand: "AMD",
    category: "cpu",
    source: CURATED,
    verified: true,
    verifiedSource: [SOURCES.amd],
    verifiedAt: VERIFIED_AT,
    // AMD's page lists Default TDP 65W and no max power / PPT row.
    compat: { socket: "AM5", tdpW: 65, maxPowerDrawW: null, integratedGraphics: true },
  }),
  part({
    id: "mb-msi-pro-b760m-p-ddr4",
    name: "MSI PRO B760M-P DDR4",
    brand: "MSI",
    category: "motherboard",
    source: CURATED,
    verified: true,
    verifiedSource: [SOURCES.msiB760],
    verifiedAt: VERIFIED_AT,
    compat: {
      socket: "LGA1700",
      chipset: "B760",
      ramType: "DDR4",
      ramSlots: 4,
      maxRamGB: 128,
      formFactor: "Micro-ATX",
      biosWarning: null,
    },
  }),
  part({
    id: "mb-msi-pro-b650m-a-wifi",
    name: "MSI PRO B650M-A WIFI",
    brand: "MSI",
    category: "motherboard",
    source: CURATED,
    verified: true,
    verifiedSource: [SOURCES.msiB650],
    verifiedAt: VERIFIED_AT,
    compat: {
      socket: "AM5",
      chipset: "B650",
      ramType: "DDR5",
      ramSlots: 4,
      maxRamGB: 256,
      formFactor: "Micro-ATX",
      biosWarning: null,
    },
  }),
  part({
    id: "ram-kingston-fury-beast-ddr4-16gb-kf432c16bbk2-16",
    name: "Kingston FURY Beast DDR4 16GB (2x8GB) 3200",
    brand: "Kingston",
    category: "ram",
    source: CURATED,
    verified: true,
    verifiedSource: [SOURCES.kingstonDdr4],
    verifiedAt: VERIFIED_AT,
    compat: { type: "DDR4", speedMt: 3200, modules: 2, capacityPerModuleGB: 8 },
  }),
  part({
    id: "ram-kingston-fury-beast-ddr5-32gb-kf560c36bbe2k2-32",
    name: "Kingston FURY Beast DDR5 32GB (2x16GB) 6000 CL36",
    brand: "Kingston",
    category: "ram",
    source: CURATED,
    verified: true,
    verifiedSource: [SOURCES.kingstonDdr5],
    verifiedAt: VERIFIED_AT,
    compat: { type: "DDR5", speedMt: 6000, modules: 2, capacityPerModuleGB: 16 },
  }),
  part({
    id: "gpu-gigabyte-rtx-4070-windforce-oc-12g",
    name: "Gigabyte GeForce RTX 4070 WINDFORCE OC 12G",
    brand: "Gigabyte",
    category: "gpu",
    source: CURATED,
    verified: true,
    // Board length from Gigabyte; board power from NVIDIA's RTX 4070 page.
    verifiedSource: [SOURCES.gigabyte4070, SOURCES.nvidia4070],
    verifiedAt: VERIFIED_AT,
    compat: { lengthMm: 261, tdpW: null, powerDrawW: 200, powerConnectors: null },
  }),
  part({
    id: "gpu-gigabyte-rtx-4060-windforce-oc-8g",
    name: "Gigabyte GeForce RTX 4060 WINDFORCE OC 8G",
    brand: "Gigabyte",
    category: "gpu",
    source: CURATED,
    verified: true,
    // Board length from Gigabyte; board power from NVIDIA's RTX 4060 page.
    verifiedSource: [SOURCES.gigabyte4060, SOURCES.nvidia4060],
    verifiedAt: VERIFIED_AT,
    compat: { lengthMm: 192, tdpW: null, powerDrawW: 115, powerConnectors: null },
  }),
  part({
    id: "psu-corsair-rm750e",
    name: "Corsair RM750e 750W ATX Power Supply",
    brand: "Corsair",
    category: "psu",
    source: CURATED,
    verified: true,
    verifiedSource: [SOURCES.corsair],
    verifiedAt: VERIFIED_AT,
    // Efficiency, modularity and connectors are not read by Milestone 1 rules,
    // so they were not verified and stay null.
    compat: {
      wattageW: 750,
      efficiency: null,
      modular: null,
      formFactor: "ATX",
      availableConnectors: null,
    },
  }),
  part({
    id: "case-fractal-pop-air-black-solid",
    name: "Fractal Design Pop Air Black Solid",
    brand: "Fractal Design",
    category: "case",
    source: CURATED,
    verified: true,
    verifiedSource: [SOURCES.fractal],
    verifiedAt: VERIFIED_AT,
    compat: {
      formFactorSupport: ["ATX", "Micro-ATX", "Mini-ITX"],
      // 405 mm is the GPU limit with the front fan mounted.
      maxGpuLengthMm: 405,
      maxCoolerHeightMm: 170,
      psuSupport: ["ATX"],
      radiatorSupportMm: [120, 240, 280],
    },
  }),
  part({
    id: "cooler-deepcool-ak400",
    name: "DeepCool AK400",
    brand: "DeepCool",
    category: "cooler",
    source: CURATED,
    verified: true,
    verifiedSource: [SOURCES.deepcool],
    verifiedAt: VERIFIED_AT,
    compat: {
      supportedSockets: ["AM4", "AM5", "LGA1700"],
      heightMm: 155,
      radiatorSizeMm: null,
      tdpRatingW: 220,
    },
  }),
  part({
    id: "cpu-amd-ryzen-7-7800x3d",
    name: "AMD Ryzen 7 7800X3D",
    brand: "AMD",
    category: "cpu",
    source: CURATED,
    verified: true,
    verifiedSource: [SOURCES.amd7800x3d],
    verifiedAt: VERIFIED_AT,
    // AMD's page lists Default TDP 120W and no max power / PPT row.
    compat: { socket: "AM5", tdpW: 120, maxPowerDrawW: null, integratedGraphics: true },
  }),
  part({
    id: "cpu-amd-ryzen-5-5600x",
    name: "AMD Ryzen 5 5600X",
    brand: "AMD",
    category: "cpu",
    source: CURATED,
    verified: true,
    verifiedSource: [SOURCES.amd5600x],
    verifiedAt: VERIFIED_AT,
    // AMD's page says "Graphics Model: Discrete Graphics Card Required" (no iGPU).
    compat: { socket: "AM4", tdpW: 65, maxPowerDrawW: null, integratedGraphics: false },
  }),
  part({
    id: "mb-msi-mag-b650-tomahawk-wifi",
    name: "MSI MAG B650 TOMAHAWK WIFI",
    brand: "MSI",
    category: "motherboard",
    source: CURATED,
    verified: true,
    verifiedSource: [SOURCES.msiB650Tomahawk],
    verifiedAt: VERIFIED_AT,
    compat: {
      socket: "AM5",
      chipset: "B650",
      ramType: "DDR5",
      ramSlots: 4,
      maxRamGB: 256,
      formFactor: "ATX",
      biosWarning: null,
    },
  }),
  part({
    id: "mb-asus-prime-b550m-a",
    name: "ASUS PRIME B550M-A",
    brand: "ASUS",
    category: "motherboard",
    source: CURATED,
    verified: true,
    verifiedSource: [SOURCES.asusB550],
    verifiedAt: VERIFIED_AT,
    compat: {
      socket: "AM4",
      chipset: "B550",
      ramType: "DDR4",
      ramSlots: 4,
      maxRamGB: 128,
      formFactor: "Micro-ATX",
      biosWarning: null,
    },
  }),
  part({
    id: "psu-corsair-rm850e",
    name: "Corsair RM850e 850W ATX Power Supply",
    brand: "Corsair",
    category: "psu",
    source: CURATED,
    verified: true,
    verifiedSource: [SOURCES.corsairRm850],
    verifiedAt: VERIFIED_AT,
    // Efficiency, modularity and connectors are not read by Milestone 1 rules.
    compat: {
      wattageW: 850,
      efficiency: null,
      modular: null,
      formFactor: "ATX",
      availableConnectors: null,
    },
  }),
  part({
    id: "case-nzxt-h5-flow",
    name: "NZXT H5 Flow",
    brand: "NZXT",
    category: "case",
    source: CURATED,
    verified: true,
    verifiedSource: [SOURCES.nzxtH5],
    verifiedAt: VERIFIED_AT,
    compat: {
      formFactorSupport: ["ATX", "Micro-ATX", "Mini-ITX"],
      maxGpuLengthMm: 410,
      maxCoolerHeightMm: 170,
      psuSupport: ["ATX"],
      radiatorSupportMm: [240, 280, 360],
    },
  }),
  part({
    id: "ram-kingston-fury-beast-ddr5-16gb-kf560c36bbek2-16",
    name: "Kingston FURY Beast DDR5 16GB (2x8GB) 6000 CL36",
    brand: "Kingston",
    category: "ram",
    source: CURATED,
    verified: true,
    verifiedSource: [SOURCES.kingstonDdr5_6000_16],
    verifiedAt: VERIFIED_AT,
    compat: { type: "DDR5", speedMt: 6000, modules: 2, capacityPerModuleGB: 8 },
  }),
  part({
    id: "ram-kingston-fury-beast-ddr5-16gb-kf556c36bbek2-16",
    name: "Kingston FURY Beast DDR5 16GB (2x8GB) 5600 CL36",
    brand: "Kingston",
    category: "ram",
    source: CURATED,
    verified: true,
    verifiedSource: [SOURCES.kingstonDdr5_5600_16],
    verifiedAt: VERIFIED_AT,
    compat: { type: "DDR5", speedMt: 5600, modules: 2, capacityPerModuleGB: 8 },
  }),
  part({
    id: "ram-kingston-fury-beast-ddr4-32gb-kf432c16bb1k2-32",
    name: "Kingston FURY Beast DDR4 32GB (2x16GB) 3200 CL16",
    brand: "Kingston",
    category: "ram",
    source: CURATED,
    verified: true,
    verifiedSource: [SOURCES.kingstonDdr4_32],
    verifiedAt: VERIFIED_AT,
    compat: { type: "DDR4", speedMt: 3200, modules: 2, capacityPerModuleGB: 16 },
  }),
  part({
    id: "gpu-msi-rtx-4070-ventus-3x-e-12g-oc",
    name: "MSI GeForce RTX 4070 VENTUS 3X E 12G OC",
    brand: "MSI",
    category: "gpu",
    source: CURATED,
    verified: true,
    // MSI lists the card length and 200 W consumption; NVIDIA is the chip source.
    verifiedSource: [SOURCES.msi4070Ventus, SOURCES.nvidia4070],
    verifiedAt: VERIFIED_AT,
    compat: { lengthMm: 308, tdpW: null, powerDrawW: 200, powerConnectors: null },
  }),
  part({
    id: "cpu-amd-ryzen-7-7700x",
    name: "AMD Ryzen 7 7700X",
    brand: "AMD",
    category: "cpu",
    source: CURATED,
    verified: true,
    verifiedSource: [SOURCES.amd7700x],
    verifiedAt: VERIFIED_AT,
    // AMD's page lists Default TDP 105W and no max power / PPT row.
    compat: { socket: "AM5", tdpW: 105, maxPowerDrawW: null, integratedGraphics: true },
  }),
  part({
    id: "mb-msi-pro-b760m-a-wifi-ddr4",
    name: "MSI PRO B760M-A WIFI DDR4",
    brand: "MSI",
    category: "motherboard",
    source: CURATED,
    verified: true,
    verifiedSource: [SOURCES.msiB760mA],
    verifiedAt: VERIFIED_AT,
    compat: {
      socket: "LGA1700",
      chipset: "B760",
      ramType: "DDR4",
      ramSlots: 4,
      maxRamGB: 128,
      formFactor: "Micro-ATX",
      biosWarning: null,
    },
  }),
  part({
    id: "gpu-msi-rtx-4060-ventus-2x-black-8g-oc",
    name: "MSI GeForce RTX 4060 VENTUS 2X BLACK 8G OC",
    brand: "MSI",
    category: "gpu",
    source: CURATED,
    verified: true,
    // MSI lists the 199 mm length; NVIDIA lists 115 W board power.
    verifiedSource: [SOURCES.msi4060Ventus, SOURCES.nvidia4060],
    verifiedAt: VERIFIED_AT,
    compat: { lengthMm: 199, tdpW: null, powerDrawW: 115, powerConnectors: null },
  }),
  part({
    id: "psu-corsair-rm1000e",
    name: "Corsair RM1000e 1000W ATX Power Supply",
    brand: "Corsair",
    category: "psu",
    source: CURATED,
    verified: true,
    verifiedSource: [SOURCES.corsairRm1000],
    verifiedAt: VERIFIED_AT,
    compat: {
      wattageW: 1000,
      efficiency: null,
      modular: null,
      formFactor: "ATX",
      availableConnectors: null,
    },
  }),
  part({
    id: "case-fractal-pop-mini-air",
    name: "Fractal Design Pop Mini Air",
    brand: "Fractal Design",
    category: "case",
    source: CURATED,
    verified: true,
    verifiedSource: [SOURCES.fractalPopMini],
    verifiedAt: VERIFIED_AT,
    compat: {
      formFactorSupport: ["Micro-ATX", "Mini-ITX"],
      maxGpuLengthMm: 365,
      maxCoolerHeightMm: 170,
      psuSupport: ["ATX"],
      radiatorSupportMm: [120, 240],
    },
  }),
  part({
    id: "case-nzxt-h7-flow",
    name: "NZXT H7 Flow",
    brand: "NZXT",
    category: "case",
    source: CURATED,
    verified: true,
    verifiedSource: [SOURCES.nzxtH7],
    verifiedAt: VERIFIED_AT,
    compat: {
      formFactorSupport: ["ATX", "Micro-ATX", "Mini-ITX"],
      maxGpuLengthMm: 410,
      maxCoolerHeightMm: 185,
      psuSupport: ["ATX"],
      radiatorSupportMm: [140, 360, 420],
    },
  }),
];

const unverified = [
  part({
    id: "cooler-be-quiet-pure-rock-2-black",
    name: "be quiet! Pure Rock 2 Black",
    brand: "be quiet!",
    category: "cooler",
    source: "docyx/pc-part-dataset seed; unverified (spec page blocked)",
    verified: false,
    verifiedSource: null,
    verifiedAt: null,
    // Not verified against a manufacturer spec page. No field filled from memory.
    compat: { supportedSockets: null, heightMm: null, radiatorSizeMm: null, tdpRatingW: null },
  }),
  part({
    id: "cooler-cooler-master-hyper-212-black-edition",
    name: "Cooler Master Hyper 212 Black Edition",
    brand: "Cooler Master",
    category: "cooler",
    source: "manufacturer spec; partial (no TDP rating published)",
    verified: false,
    verifiedSource: [SOURCES.coolermaster212],
    verifiedAt: VERIFIED_AT,
    // Sockets and height are from the Cooler Master page. It lists no TDP
    // rating, and no AM5 or LGA1700 support, so this part stays unverified.
    compat: { supportedSockets: ["AM4"], heightMm: 158.8, radiatorSizeMm: null, tdpRatingW: null },
  }),
  part({
    id: "cooler-thermalright-peerless-assassin-120-se",
    name: "Thermalright Peerless Assassin 120 SE",
    brand: "Thermalright",
    category: "cooler",
    source: "manufacturer spec; partial (no TDP rating published)",
    verified: false,
    verifiedSource: [SOURCES.thermalrightPa120se],
    verifiedAt: VERIFIED_AT,
    // The page lists Intel 115X/1200/1700/1851 and AMD AM4/AM5, 155 mm height,
    // but no TDP rating, so the part stays unverified.
    compat: { supportedSockets: ["AM4", "AM5", "LGA1700"], heightMm: 155, radiatorSizeMm: null, tdpRatingW: null },
  }),
];

function readRaw(category) {
  try {
    const data = JSON.parse(readFileSync(join(ROOT, "data", "raw", RAW_FILES[category]), "utf8"));
    return Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}

// One AIO in the unverified remainder. Only its name comes from the raw
// dataset; all compatibility fields stay unknown (null) until hand-checked.
const rawCoolers = readRaw("cooler");
const aio = rawCoolers?.find((r) => r.name === "ARCTIC Liquid Freezer III 360");
if (aio) {
  unverified.push(
    part({
      id: "cooler-arctic-liquid-freezer-iii-360",
      name: aio.name,
      brand: "ARCTIC",
      category: "cooler",
      source: "docyx/pc-part-dataset (name only); unverified",
      verified: false,
      verifiedSource: null,
      verifiedAt: null,
      compat: { supportedSockets: null, heightMm: null, radiatorSizeMm: null, tdpRatingW: null },
    }),
  );
} else {
  console.warn("raw cooler data not found; skipping the unverified AIO");
}

const all = [...verified, ...unverified].sort((a, b) => a.id.localeCompare(b.id));

const ids = all.map((p) => p.id);
if (new Set(ids).size !== ids.length) throw new Error("duplicate part ids");
for (const p of all.filter((x) => x.verified)) {
  if (!Array.isArray(p.verifiedSource) || p.verifiedSource.length === 0) {
    throw new Error(`${p.id}: verified part needs a non-empty verifiedSource`);
  }
  if (!p.verifiedAt) throw new Error(`${p.id}: verified part needs verifiedAt`);
}

const FILES = {
  cpus: "cpu",
  motherboards: "motherboard",
  ram: "ram",
  gpus: "gpu",
  psus: "psu",
  cases: "case",
  coolers: "cooler",
};

for (const [file, category] of Object.entries(FILES)) {
  const parts = all.filter((p) => p.category === category);
  writeFileSync(join(ROOT, "data", "parts", `${file}.json`), `${JSON.stringify(parts, null, 2)}\n`);
  console.log(`${file}.json: ${parts.length} parts`);
}

const meta = {
  lastUpdated: LAST_UPDATED,
  sources: [
    {
      name: "pc-part-dataset (docyx, MIT)",
      url: "https://github.com/docyx/pc-part-dataset",
      note: "Seed source only; compatibility fields are hand-curated/verified per part.",
    },
    {
      name: "Manufacturer specification pages",
      url: "see each verified part's verifiedSource",
      note: "Used to hand-verify every compatibility field read by a Milestone 1 rule.",
    },
  ],
  notes:
    "Milestone 1 seed subset: two fully verified demo builds plus an unverified remainder. Prices are hidden (null). Unknown specs produce warnings. Unverified parts are not hand-checked against manufacturer specs.",
};
writeFileSync(join(ROOT, "data", "meta.json"), `${JSON.stringify(meta, null, 2)}\n`);
console.log("meta.json written");
