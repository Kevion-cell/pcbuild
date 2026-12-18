"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { checkBuild, estimatePowerDraw } from "@/lib/compat/check";
import { STATUS_LABEL } from "@/lib/compat/types";
import type { CheckStatus, CompatResult } from "@/lib/compat/types";
import { partsData, resolveBuild } from "@/lib/loadParts";
import type { BuildSelection } from "@/types/parts";

type SelectorKey = keyof BuildSelection;
type Theme = "crimson" | "sand";

const THEME_STORAGE_KEY = "pcbuild-theme";
const INTRO_SEEN_KEY = "pcbuild-intro-seen";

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

const LEFT_KEYS: SelectorKey[] = ["cpu", "motherboard", "ram", "gpu"];
const RIGHT_KEYS: SelectorKey[] = ["psu", "case", "cooler"];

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
  pass: "status-pass",
  warning: "status-warning",
  fail: "status-fail",
  skipped: "status-skipped",
};

const STATUS_BAR: Record<CheckStatus, string> = {
  pass: "bar-pass",
  warning: "bar-warning",
  fail: "bar-fail",
  skipped: "bar-skipped",
};

const COUNT_LABEL: Record<CheckStatus, string> = {
  pass: "PASS",
  warning: "WARN",
  fail: "FAIL",
  skipped: "SKIP",
};

function selectionKey(s: BuildSelection): string {
  return JSON.stringify(
    (Object.keys(s) as SelectorKey[])
      .filter((k) => s[k])
      .sort()
      .map((k) => [k, s[k]])
  );
}

function confidenceLabel(r: CompatResult): string | null {
  if (r.status === "fail" && r.confidence === "unverified") {
    return "Likely incompatible (data not hand-checked)";
  }
  if (r.confidence === "unverified") return "Data not hand-checked";
  if (r.confidence === "verified") return "Verified data";
  return null;
}

function PresetButton({
  title,
  caption,
  active,
  onClick,
}: {
  title: string;
  caption: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className="btn-preset clip-corner group flex items-center justify-between gap-3 px-4 py-2.5 text-left font-mono-hud transition"
    >
      <span className="flex flex-col leading-tight">
        <span className="text-[11px] font-bold uppercase tracking-[0.2em]">{title}</span>
        <span className="mt-1 text-[9px] font-medium uppercase tracking-[0.18em] opacity-60">
          {caption}
        </span>
      </span>
      <span
        aria-hidden="true"
        className={`text-base transition group-hover:translate-x-0.5 ${
          active ? "text-white" : "accent-text"
        }`}
      >
        ▸
      </span>
    </button>
  );
}

function PartSelect({
  selector,
  value,
  onChange,
  wire,
}: {
  selector: (typeof SELECTORS)[number];
  value: string;
  onChange: (value: string) => void;
  wire: "left" | "right";
}) {
  const { label, options } = selector;
  return (
    <label
      className={`hud-panel hud-corners flex flex-col gap-2 p-3 ${
        wire === "left" ? "wire-left" : "wire-right"
      }`}
    >
      <span className="flex items-center gap-1.5 font-mono-hud text-[10px] font-bold uppercase tracking-[0.25em] accent-text">
        <span aria-hidden="true" className="accent-dim">
          ▸
        </span>
        {label}
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="hud-select w-full cursor-pointer px-3 py-2 text-sm"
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
  );
}

export default function Builder() {
  const [selection, setSelection] = useState<BuildSelection>({});
  const [theme, setTheme] = useState<Theme>("crimson");
  const [introOpen, setIntroOpen] = useState(false);
  const introRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "crimson" || saved === "sand") setTheme(saved);
    if (!window.sessionStorage.getItem(INTRO_SEEN_KEY)) setIntroOpen(true);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    if (!introOpen) return;
    introRef.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [introOpen]);

  const parts = useMemo(() => resolveBuild(selection), [selection]);
  const results = useMemo(() => checkBuild(parts), [parts]);
  const estimate = useMemo(() => estimatePowerDraw(parts.cpu, parts.gpu), [parts]);

  const counts = useMemo(() => {
    const c: Record<CheckStatus, number> = { pass: 0, warning: 0, fail: 0, skipped: 0 };
    for (const r of results) c[r.status] += 1;
    return c;
  }, [results]);

  const selectedCount = useMemo(
    () => Object.values(selection).filter(Boolean).length,
    [selection]
  );

  const activePreset = useMemo(() => {
    const current = selectionKey(selection);
    if (current === selectionKey(PRESET_A)) return "A";
    if (current === selectionKey(PRESET_B)) return "B";
    return null;
  }, [selection]);

  function update(key: SelectorKey, value: string) {
    setSelection((prev) => ({ ...prev, [key]: value === "" ? undefined : value }));
  }

  function choosePlatform(platform: "intel" | "amd") {
    setSelection(platform === "intel" ? PRESET_A : PRESET_B);
    setTheme(platform === "intel" ? "sand" : "crimson");
    window.sessionStorage.setItem(INTRO_SEEN_KEY, "1");
    setIntroOpen(false);
  }

  function skipIntro() {
    window.sessionStorage.setItem(INTRO_SEEN_KEY, "1");
    setIntroOpen(false);
  }

  const byKey = (key: SelectorKey) => SELECTORS.find((s) => s.key === key)!;

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3 font-mono-hud text-[11px] uppercase tracking-[0.35em] accent-text">
          <span className="pulse-dot h-2 w-2 rounded-full accent-bg" aria-hidden="true" />
          <span>Sys // Build Diagnostics</span>
          <span className="header-line hidden h-px flex-1 sm:block" aria-hidden="true" />
          <span className="hidden text-faint sm:inline">
            {activePreset === "A" ? "Intel // Sand" : activePreset === "B" ? "AMD // Crimson" : "Manual"}
          </span>
        </div>
        <h1 className="text-balance text-3xl font-bold uppercase leading-tight tracking-[0.08em] text-foreground sm:text-4xl">
          PC Build{" "}
          <span className="title-accent glow-accent">Compatibility</span> Checker
        </h1>
        <p className="max-w-2xl text-sm text-muted">
          Milestone 1: rules-based checks. No AI recommendations yet, and prices are not shown.
          Unknown specs produce warnings instead of guesses.
        </p>
      </header>

      <details className="hud-panel hud-corners p-4 text-sm">
        <summary className="cursor-pointer font-mono-hud text-xs font-semibold uppercase tracking-[0.22em]">
          How to use
        </summary>
        <ol className="mt-3 list-decimal space-y-1.5 pl-5">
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

      <div className="hud-panel hud-corners flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 font-mono-hud text-[10px] font-bold uppercase tracking-[0.25em] accent-text">
            <span aria-hidden="true" className="accent-dim">
              ▸
            </span>
            Quick load
          </span>
          <button
            type="button"
            onClick={() => setSelection({})}
            className="btn-ghost clip-corner px-3 py-1 font-mono-hud text-[10px] font-semibold uppercase tracking-[0.2em] transition"
          >
            Clear
          </button>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <PresetButton
            title="Load Build A"
            caption="Intel / DDR4"
            active={activePreset === "A"}
            onClick={() => {
              setSelection(PRESET_A);
              setTheme("sand");
            }}
          />
          <PresetButton
            title="Load Build B"
            caption="AMD / DDR5"
            active={activePreset === "B"}
            onClick={() => {
              setSelection(PRESET_B);
              setTheme("crimson");
            }}
          />
        </div>
      </div>

      <section className="flex flex-col gap-4" aria-label="Part selection">
        <h2 className="font-mono-hud text-base font-bold uppercase tracking-[0.3em] accent-text">
          System Assembly
        </h2>

        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:items-stretch lg:gap-x-12">
          <div className="order-2 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:order-none lg:flex lg:flex-col">
            {LEFT_KEYS.map((key) => (
              <PartSelect
                key={key}
                selector={byKey(key)}
                value={selection[key] ?? ""}
                onChange={(v) => update(key, v)}
                wire="left"
              />
            ))}
          </div>

          <div className="order-1 relative flex items-center justify-center lg:order-none">
            <div
              aria-hidden="true"
              className="spine-y pointer-events-none absolute inset-y-6 -left-5 hidden w-px lg:block"
            />
            <div
              aria-hidden="true"
              className="spine-y pointer-events-none absolute inset-y-6 -right-5 hidden w-px lg:block"
            />
            <div
              aria-hidden="true"
              className="wire-stub pointer-events-none absolute left-[-20px] top-1/2 hidden w-5 lg:block"
            />
            <div
              aria-hidden="true"
              className="wire-stub pointer-events-none absolute right-[-20px] top-1/2 hidden w-5 lg:block"
            />

            <div className="hud-panel hud-corners glow-panel w-full max-w-xs p-5 text-center lg:w-56">
              <svg
                viewBox="0 0 64 64"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="accent-ink mx-auto h-20 w-20"
              >
                <rect x="20" y="8" width="24" height="48" rx="2" />
                <rect x="24" y="14" width="16" height="12" rx="1" />
                <circle cx="32" cy="34" r="4" />
                <circle cx="32" cy="44" r="4" />
                <line x1="26" y1="52" x2="38" y2="52" />
                <line x1="8" y1="32" x2="18" y2="32" />
                <line x1="46" y1="32" x2="56" y2="32" />
              </svg>
              <p className="mt-3 font-mono-hud text-[11px] font-bold uppercase tracking-[0.3em] accent-text">
                System Unit
              </p>
              <p className="mt-1 font-mono-hud text-[10px] uppercase tracking-[0.15em] text-faint">
                {selectedCount} / 7 parts
              </p>
              {parts.cpu && (
                <p className="glow-accent mt-1 font-mono-hud text-lg font-bold accent-strong">
                  {Math.round(estimate.watts)}
                  <span className="ml-1 text-xs accent-text">W</span>
                </p>
              )}
            </div>
          </div>

          <div className="order-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:order-none lg:flex lg:flex-col">
            {RIGHT_KEYS.map((key) => (
              <PartSelect
                key={key}
                selector={byKey(key)}
                value={selection[key] ?? ""}
                onChange={(v) => update(key, v)}
                wire="right"
              />
            ))}
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-4" aria-label="Compatibility results" aria-live="polite">
        <div className="divider flex flex-wrap items-center justify-between gap-3 border-b pb-3">
          <h2 className="font-mono-hud text-base font-bold uppercase tracking-[0.3em] accent-text">
            Results
          </h2>
          <div className="flex flex-wrap gap-1.5 font-mono-hud text-[10px] font-bold uppercase tracking-[0.15em]">
            {(["pass", "warning", "fail", "skipped"] as CheckStatus[]).map((s) => (
              <span key={s} className={`chip border px-2 py-0.5 ${STATUS_STYLE[s]}`}>
                {COUNT_LABEL[s]} {counts[s]}
              </span>
            ))}
          </div>
        </div>

        {parts.cpu && (
          <div className="hud-panel hud-corners flex flex-wrap items-center gap-x-8 gap-y-3 p-4">
            <div className="font-mono-hud">
              <p className="text-[10px] uppercase tracking-[0.25em] text-muted">Est. draw</p>
              <p className="glow-accent text-2xl font-bold accent-strong">
                {Math.round(estimate.watts)}
                <span className="ml-1 text-sm accent-text">W</span>
              </p>
            </div>
            <div className="divider border-l pl-8 font-mono-hud">
              <p className="text-[10px] uppercase tracking-[0.25em] text-muted">Recommended PSU</p>
              <p className="text-2xl font-bold accent-text">
                {Math.round(estimate.recommendedW)}
                <span className="ml-1 text-sm accent-dim">W</span>
              </p>
            </div>
            {estimate.basedOnTdp.length > 0 && (
              <p className="font-mono-hud text-[11px] uppercase tracking-wide text-warning">
                Some power is based on TDP, actual draw may be higher.
              </p>
            )}
          </div>
        )}

        <ul className="grid grid-cols-1 gap-2 xl:grid-cols-2">
          {results.map((r) => {
            const confidence = confidenceLabel(r);
            return (
              <li key={r.rule} className="hud-panel flex items-stretch overflow-hidden">
                <span className={`w-1 shrink-0 ${STATUS_BAR[r.status]}`} aria-hidden="true" />
                <div className="flex flex-1 items-start justify-between gap-3 p-3">
                  <div className="min-w-0">
                    <p className="font-mono-hud text-sm font-semibold uppercase tracking-wide text-foreground">
                      {RULE_LABEL[r.rule] ?? r.rule}
                    </p>
                    <p className="mt-0.5 text-sm text-muted">{r.reason}</p>
                    {confidence && (
                      <p className="mt-1 font-mono-hud text-[10px] uppercase tracking-wide text-faint">
                        {confidence}
                      </p>
                    )}
                  </div>
                  <span
                    className={`badge shrink-0 border px-2.5 py-0.5 font-mono-hud text-[10px] font-bold uppercase tracking-[0.18em] ${STATUS_STYLE[r.status]}`}
                  >
                    {STATUS_LABEL[r.status]}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <footer className="divider flex flex-wrap items-center justify-between gap-2 border-t pt-3 font-mono-hud text-[10px] uppercase tracking-[0.25em] text-faint">
        <span>Rules-based compat engine</span>
        <span>Milestone 1</span>
      </footer>

      {introOpen && (
        <div
          ref={introRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label="Choose your platform"
          className="intro-fade fixed inset-0 z-50 flex flex-col gap-4 bg-background p-4 transition-colors duration-300 focus:outline-none sm:p-6"
        >
          <div className="flex flex-1 flex-col gap-4 sm:flex-row">
            <button
              type="button"
              onMouseEnter={() => setTheme("sand")}
              onFocus={() => setTheme("sand")}
              onClick={() => choosePlatform("intel")}
              className="group relative flex flex-1 flex-col items-center justify-center gap-5 overflow-hidden rounded-2xl border border-[#d3c6b1] bg-[#efe6d5] p-6 text-center text-[#2b2621] shadow-[0_24px_60px_rgba(43,38,33,0.25)] transition-all duration-300 sm:p-10 sm:hover:flex-[1.15] sm:focus-visible:flex-[1.15]"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-8 left-1/2 -translate-x-1/2 font-mono-hud text-[8rem] font-bold uppercase leading-none tracking-tighter text-[#2b2621]/5 sm:text-[11rem]"
              >
                Intel
              </span>
              <span className="font-mono-hud text-[10px] font-bold uppercase tracking-[0.4em] text-[#b03418]">
                01 // Sand protocol
              </span>
              <span className="font-mono-hud text-4xl font-bold uppercase tracking-[0.2em] sm:text-6xl">
                Intel
              </span>
              <span className="max-w-xs text-sm text-[#5f5a52]">
                Warm cream, glass panels and a clean modern shell.
              </span>
              <span className="mt-2 inline-flex items-center gap-2 rounded-full border border-[#e73213]/40 bg-white/60 px-4 py-1.5 font-mono-hud text-[10px] font-bold uppercase tracking-[0.2em] text-[#b03418]">
                Enter with Build A <span aria-hidden="true">→</span>
              </span>
            </button>

            <button
              type="button"
              onMouseEnter={() => setTheme("crimson")}
              onFocus={() => setTheme("crimson")}
              onClick={() => choosePlatform("amd")}
              className="group relative flex flex-1 flex-col items-center justify-center gap-5 overflow-hidden rounded-2xl border border-[#3f0411] bg-[#070305] p-6 text-center text-[#f6ebee] shadow-[0_24px_60px_rgba(0,0,0,0.6),0_0_40px_rgba(255,31,75,0.25)] transition-all duration-300 sm:p-10 sm:hover:flex-[1.15] sm:focus-visible:flex-[1.15]"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-8 left-1/2 -translate-x-1/2 font-mono-hud text-[8rem] font-bold uppercase leading-none tracking-tighter text-[#ff1f4b]/10 sm:text-[11rem]"
              >
                AMD
              </span>
              <span className="font-mono-hud text-[10px] font-bold uppercase tracking-[0.4em] text-[#ff7d94]">
                02 // Crimson protocol
              </span>
              <span className="glow-accent font-mono-hud text-4xl font-bold uppercase tracking-[0.2em] sm:text-6xl">
                AMD
              </span>
              <span className="max-w-xs text-sm text-[#a3a3a3]">
                Dark HUD, neon edges and a crimson cyberpunk core.
              </span>
              <span className="mt-2 inline-flex items-center gap-2 rounded-full border border-[#ff1f4b]/40 bg-[#ff1f4b]/10 px-4 py-1.5 font-mono-hud text-[10px] font-bold uppercase tracking-[0.2em] text-[#ffb3c0]">
                Enter with Build B <span aria-hidden="true">→</span>
              </span>
            </button>
          </div>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={skipIntro}
              className="btn-ghost clip-corner px-4 py-1.5 font-mono-hud text-[10px] font-semibold uppercase tracking-[0.2em] transition"
            >
              Enter without a build
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
