"use client";

import { useMemo, useState } from "react";
import { checkBuild, estimatePowerDraw } from "@/lib/compat/check";
import { STATUS_LABEL } from "@/lib/compat/types";
import type { CheckStatus, CompatResult } from "@/lib/compat/types";
import { partsData, resolveBuild } from "@/lib/loadParts";
import type { BuildSelection } from "@/types/parts";

type SelectorKey = keyof BuildSelection;

const SELECTORS: Array<{
  key: SelectorKey;
  label: string;
  options: Array<{ id: string; name: string; verified: boolean }>;
}> = [
  { key: "cpu", label: "CPU", options: partsData.cpus },
  { key: "motherboard", label: "Motherboard", options: partsData.motherboards },
  { key: "ram", label: "RAM", options: partsData.ram },
  { key: "gpu", label: "GPU", options: partsData.gpus },
  { key: "psu", label: "Power supply", options: partsData.psus },
  { key: "case", label: "Case", options: partsData.cases },
  { key: "cooler", label: "Cooler", options: partsData.coolers },
];

const PRESET_A: BuildSelection = {
  cpu: "cpu-intel-core-i5-12400",
  motherboard: "mb-msi-pro-b760m-p-ddr4",
  ram: "ram-kingston-fury-beast-ddr4-16gb-kf432c16bbk2-16",
  gpu: "gpu-gigabyte-rtx-4070-windforce-oc-12g",
  psu: "psu-corsair-rm750e",
  case: "case-fractal-pop-air-black-solid",
  cooler: "cooler-deepcool-ak400",
};

const PRESET_B: BuildSelection = {
  cpu: "cpu-amd-ryzen-5-7600",
  motherboard: "mb-msi-pro-b650m-a-wifi",
  ram: "ram-kingston-fury-beast-ddr5-32gb-kf560c36bbe2k2-32",
  gpu: "gpu-gigabyte-rtx-4060-windforce-oc-8g",
  psu: "psu-corsair-rm750e",
  case: "case-fractal-pop-air-black-solid",
  cooler: "cooler-deepcool-ak400",
};

const RULE_LABEL: Record<string, string> = {
  "cpu-motherboard-socket": "CPU socket",
  "ram-motherboard-type": "RAM type",
  "ram-motherboard-slots": "RAM slots",
  "ram-motherboard-capacity": "RAM capacity",
  "gpu-case-length": "GPU length",
  "cooler-case-height": "Cooler height",
  "motherboard-case-form-factor": "Motherboard form factor",
  "psu-case-form-factor": "PSU form factor",
  "psu-wattage": "Power supply wattage",
  "cpu-cooler-rating": "CPU cooler rating",
  "cpu-integrated-graphics": "Integrated graphics",
  "cooler-case-radiator": "Radiator support",
};

const STATUS_STYLE: Record<CheckStatus, string> = {
  pass: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
  warning: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  fail: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300",
  skipped: "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300",
};

function confidenceLabel(r: CompatResult): string | null {
  if (r.status === "fail" && r.confidence === "unverified") {
    return "Likely incompatible (data not hand-checked)";
  }
  if (r.confidence === "unverified") return "Data not hand-checked";
  if (r.confidence === "verified") return "Verified data";
  return null;
}

export default function Builder() {
  const [selection, setSelection] = useState<BuildSelection>({});

  const parts = useMemo(() => resolveBuild(selection), [selection]);
  const results = useMemo(() => checkBuild(parts), [parts]);
  const estimate = useMemo(() => estimatePowerDraw(parts.cpu, parts.gpu), [parts]);

  const counts = useMemo(() => {
    const c: Record<CheckStatus, number> = { pass: 0, warning: 0, fail: 0, skipped: 0 };
    for (const r of results) c[r.status] += 1;
    return c;
  }, [results]);

  function update(key: SelectorKey, value: string) {
    setSelection((prev) => ({ ...prev, [key]: value === "" ? undefined : value }));
  }

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold sm:text-3xl">PC Build Compatibility Checker</h1>
        <p className="text-sm opacity-70">
          Milestone 1: rules-based checks. No AI recommendations yet, and prices are not shown.
          Unknown specs produce warnings instead of guesses.
        </p>
      </header>

      <details className="rounded-lg border border-neutral-200 p-3 text-sm dark:border-neutral-800">
        <summary className="cursor-pointer font-medium">How to use</summary>
        <ol className="mt-2 list-decimal space-y-1 pl-5 opacity-80">
          <li>Pick parts from the dropdowns, or load Build A / Build B.</li>
          <li>
            Results update instantly. Green is compatible, amber is unknown or tight, red is
            incompatible, gray is skipped.
          </li>
          <li>
            &quot;Data not hand-checked&quot; means the part was not verified against manufacturer
            specs, so treat a red result as likely, not certain.
          </li>
          <li>
            The power estimate is rough: CPU + GPU + 75 W, with 30 percent headroom for the
            recommended PSU.
          </li>
        </ol>
      </details>

      <section className="flex flex-col gap-4" aria-label="Build presets and parts">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelection(PRESET_A)}
            className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
          >
            Load Build A (Intel)
          </button>
          <button
            type="button"
            onClick={() => setSelection(PRESET_B)}
            className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
          >
            Load Build B (AMD)
          </button>
          <button
            type="button"
            onClick={() => setSelection({})}
            className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
          >
            Clear
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SELECTORS.map(({ key, label, options }) => (
            <label key={key} className="flex flex-col gap-1 text-sm">
              <span className="font-medium">{label}</span>
              <select
                value={selection[key] ?? ""}
                onChange={(e) => update(key, e.target.value)}
                className="w-full rounded-md border border-neutral-300 bg-transparent px-2 py-1.5 dark:border-neutral-700"
              >
                <option value="">None</option>
                {options.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                    {p.verified ? "" : " (unverified)"}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3" aria-label="Compatibility results" aria-live="polite">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <h2 className="text-lg font-semibold">Results</h2>
          <span className="opacity-70">
            {counts.pass} pass, {counts.warning} warning, {counts.fail} fail, {counts.skipped} skipped
          </span>
        </div>

        {parts.cpu && (
          <p className="text-sm opacity-70">
            Rough power estimate: {Math.round(estimate.watts)} W
            {" "}(recommended {Math.round(estimate.recommendedW)} W).
            {estimate.basedOnTdp.length > 0 &&
              " Some power is based on TDP, actual draw may be higher."}
          </p>
        )}

        <ul className="flex flex-col gap-2">
          {results.map((r) => {
            const confidence = confidenceLabel(r);
            return (
              <li
                key={r.rule}
                className="flex items-start justify-between gap-3 rounded-lg border border-neutral-200 p-3 dark:border-neutral-800"
              >
                <div className="min-w-0">
                  <p className="font-medium">{RULE_LABEL[r.rule] ?? r.rule}</p>
                  <p className="text-sm opacity-75">{r.reason}</p>
                  {confidence && <p className="mt-1 text-xs opacity-60">{confidence}</p>}
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLE[r.status]}`}>
                  {STATUS_LABEL[r.status]}
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
