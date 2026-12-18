# AI PC Builder and Compatibility Checker: Progress Log

Milestone 1 progress. Last updated: 2026-12-18.

## Project

- Location: `C:\OpenCode\pcbuild\`
- Stack: Next.js 14 App Router, TypeScript, Tailwind CSS, Vitest
- Deploy target: GitHub Pages static export (`output: "export"`, `basePath: "/pcbuild"` in production only, unoptimized images)
- Goal for Milestone 1: a seeded parts database, a pure TypeScript rules-based compatibility checker, and a minimal UI. No AI recommender yet.

## Architecture rules

- Compatibility logic lives in `src/lib/compat/` as pure client-side TypeScript.
- Parts data lives in `data/parts/*.json` and is loaded through `src/lib/loadParts.ts`.
- Hand-curated JSON is the source of truth for compatibility fields. The raw dataset is only a seed for non-compatibility metadata (names, and later price/image if used). It must never override compatibility fields.
- `null` means unknown. Rules must warn on unknown values instead of guessing.
- API routes or server actions are required for anything involving AI keys, scraping, or external APIs. Keys are never exposed to the client.
- Prices, currency and `priceUpdatedAt` are nullable. Prices are skipped in Milestone 1 and no USD value is shown as PHP.

## Completed checkpoints

### Checkpoint 1: scaffold and schema

Commit: `1669265 checkpoint 1: scaffold pcbuild with types and validation tests`

- Created the Next.js 14.2.35 App Router project with TypeScript, Tailwind, ESLint and Vitest.
- Added `src/types/parts.ts`: the full part schema for CPU, motherboard, RAM, GPU, PSU, case and cooler.
- Added `src/lib/compat/types.ts`, `constants.ts` and `util.ts`:
  - `PSU_HEADROOM_MULTIPLIER = 1.3`
  - `PSU_BASE_WATTAGE_W = 75`
  - Statuses: `pass`, `warning`, `fail`, `skipped`; confidence: `verified`, `unverified`, `n/a`.
- Added `src/lib/loadParts.ts` and placeholder JSON files for all seven categories.
- Added `tests/data/validation.test.ts` covering schema, enums, unique IDs and the verified-part definition.
- Configured `next.config.mjs` for static export.

### Checkpoint 2: real seed data and demo builds

Commit: `5e81e8d checkpoint 2: seed verified parts subset and demo builds`

- Added `scripts/seed-subset.mjs`, a local manual seeder. It reads `data/raw/` (gitignored) only for names, and compatibility fields are hand-curated in the script.
- Replaced all placeholder data with 13 real parts in `data/parts/*.json`, and updated `data/meta.json`.
- Fixed two validation gaps:
  - Air coolers may have `radiatorSizeMm: null`; only AIO coolers need it.
  - GPU power is validated as `powerDrawW ?? tdpW`; CPU power as `maxPowerDrawW ?? tdpW`.
- Fixed the JSON import paths in `src/lib/loadParts.ts` that escaped the project root and broke the build.

### Checkpoint 3: rules-based compatibility checker

- Added `src/lib/compat/check.ts`, a pure TypeScript module with 12 rules:
  - CPU socket versus motherboard socket
  - RAM type, module slots and total capacity versus motherboard
  - GPU length versus case clearance
  - Cooler height versus case clearance
  - Motherboard form factor versus case support
  - PSU form factor versus case support
  - PSU wattage versus the power estimate
  - CPU power versus cooler rating (warning only, never a hard fail)
  - Integrated graphics when no GPU is selected
  - AIO radiator size versus case radiator support
- Exported `estimatePowerDraw` and `checkBuild`. Unknown values always warn; missing parts skip the rule.
- Added `tests/compat/check.test.ts` with 26 tests: both demo builds clean, power estimates, mismatches, unknown values, iGPU and radiator cases.
- Full suite: 34 tests pass. Production static export still builds.

### Checkpoint 4: minimal UI

- Replaced the starter page with `src/components/Builder.tsx` (client component) and a thin `src/app/page.tsx` wrapper.
- Seven part selectors (CPU, motherboard, RAM, GPU, PSU, case, cooler) with "None" and "(unverified)" markers.
- "Load Build A (Intel)", "Load Build B (AMD)" and "Clear" preset buttons.
- Live results list with status badges, per-rule reasons, confidence notes and a summary count.
- Rough power estimate line with the TDP fallback note.
- Unverified failures show "Likely incompatible (data not hand-checked)".
- Browser-verified against the static export: Build A shows 392 W and 10 pass / 0 warning / 0 fail / 2 skipped; Build B shows 255 W with the TDP note; a forced LGA1700 CPU on an AM5 board shows 1 fail with the socket reason. No console errors.

### Checkpoint 5: GitHub Pages deployment pipeline

- Added `.github/workflows/deploy.yml`. On a push to `master` (or manual dispatch) it installs dependencies, runs the tests, builds the static export, uploads the `out/` artifact and deploys it with the official GitHub Pages actions.
- Added `public/.nojekyll` (exported to `out/.nojekyll`) so GitHub Pages serves the `_next` directory.
- Production build verified again: static export succeeds and `.nojekyll` is present in `out/`.
- Published. Repository: `https://github.com/Kevion-cell/pcbuild`. Live site: `https://kevion-cell.github.io/pcbuild/`.
- Enabled Pages with `build_type: workflow` through the GitHub API, pushed `master`, and confirmed the live page and a `_next` JS asset both return HTTP 200.
- One-time fix: the `github-pages` environment allowed only the `main` branch, so a `master` deployment branch policy was added.

Deployment notes:

- Local `gh` is at `C:\Program Files\GitHub CLI\gh.exe` (not on PATH in the opencode shell).
- Every push to `master` runs the workflow and redeploys the site.
- Local preview: `cmd /c "npm run dev"` in `C:\OpenCode\pcbuild`, then http://localhost:3000.

### Checkpoint 6: catalog expansion

- Added six more verified parts, each checked against a manufacturer page:
  - AMD Ryzen 7 7800X3D: AM5, TDP 120 W, Radeon graphics, no max power / PPT row.
  - AMD Ryzen 5 5600X: AM4, TDP 65 W, no integrated graphics ("Discrete Graphics Card Required").
  - MSI MAG B650 TOMAHAWK WIFI: AM5, B650, DDR5, 4 slots, 256 GB, ATX.
  - ASUS PRIME B550M-A: AM4, B550, DDR4, 4 slots, 128 GB, Micro-ATX.
  - Corsair RM850e: 850 W, ATX.
  - NZXT H5 Flow: ATX/Micro-ATX/Mini-ITX, GPU 410 mm, cooler 170 mm, ATX PSU, radiators 240/280/360.
- AM4 is now represented in the catalog.
- Skipped the Gigabyte RTX 4060 Ti: NVIDIA lists "165 or 160" W TGP without an unambiguous value for this card, so no power number was recorded.
- Catalog totals: 4 CPUs, 4 motherboards, 2 RAM kits, 2 GPUs, 2 PSUs, 2 cases, 3 coolers (19 parts).
- 34 tests pass and the production export builds.

### Checkpoint 7: RAM, GPU and cooler expansion

- Added three verified Kingston RAM kits from Kingston's own part pages:
  - FURY Beast DDR5 16GB (2x8GB) 6000 CL36, KF560C36BBEK2-16
  - FURY Beast DDR5 16GB (2x8GB) 5600 CL36, KF556C36BBEK2-16
  - FURY Beast DDR4 32GB (2x16GB) 3200 CL16, KF432C16BB1K2/32
- Added the MSI GeForce RTX 4070 VENTUS 3X E 12G OC as a verified GPU: 308 mm long, 200 W, per the MSI spec page.
- Added the Cooler Master Hyper 212 Black Edition as a partially verified cooler: AM4 and 158.8 mm height from the manufacturer page. It publishes no TDP rating and lists no AM5 or LGA1700 support, so it stays `verified: false` with `tdpRatingW: null`.
- Catalog totals: 4 CPUs, 4 motherboards, 5 RAM kits, 3 GPUs, 2 PSUs, 2 cases, 4 coolers (24 parts).
- 34 tests pass and the production export builds.

### Checkpoint 8: second catalog expansion

- Added six more verified parts from manufacturer pages:
  - AMD Ryzen 7 7700X: AM5, TDP 105 W, Radeon graphics, no max power / PPT row.
  - MSI PRO B760M-A WIFI DDR4: LGA1700, B760, DDR4, 4 slots, 128 GB, Micro-ATX.
  - MSI GeForce RTX 4060 VENTUS 2X BLACK 8G OC: 199 mm, 115 W.
  - Corsair RM1000e: 1000 W, ATX.
  - Fractal Design Pop Mini Air: Micro-ATX/Mini-ITX, GPU 365 mm, cooler 170 mm, ATX PSU, radiators 120/240.
  - NZXT H7 Flow: ATX/Micro-ATX/Mini-ITX, GPU 410 mm, cooler 185 mm, ATX PSU, radiators 140/360/420.
- Added the Thermalright Peerless Assassin 120 SE as a partially verified cooler: AM4/AM5/LGA1700 and 155 mm height, but no published TDP rating, so it stays `verified: false`.
- Catalog totals: 5 CPUs, 5 motherboards, 5 RAM kits, 4 GPUs, 3 PSUs, 4 cases, 5 coolers (31 parts).
- 34 tests pass and the production export builds.

### Checkpoint 9: ten parts per category

- Every category now has 10 parts (70 total). Existing verified parts count toward the 10.
- The seed script fills each category from the raw dataset by name only. Compatibility fields for those parts stay null; the raw data never supplies a compat value.
- Name filters keep modern supported-platform parts (Ryzen 5000/7000/9000, Intel 12th to 14th gen, B550/B650/B760/X570/X670/Z690/Z790 boards, RTX 30/40 and RX 6000/7000 GPUs, DDR4/DDR5 kits). Exact duplicates and known product-line repeats are skipped.
- 27 parts are verified and 43 are unverified placeholders. Unverified parts produce unknown-value warnings by design.
- 34 tests pass and the production export builds.

## Seeded parts

### Verified demo builds

Verified means every compatibility field read by a Milestone 1 rule was checked against a manufacturer spec page opened or pasted during the session. Each verified part has a non-empty `verifiedSource` array and `verifiedAt`.

Build A (Intel/platform DDR4):

| Category | Part |
| --- | --- |
| CPU | Intel Core i5-12400 (`LGA1700`, TDP 65 W, max turbo power 117 W, iGPU) |
| Motherboard | MSI PRO B760M-P DDR4 (`LGA1700`, DDR4, 4 slots, 128 GB max, Micro-ATX) |
| RAM | Kingston FURY Beast DDR4 16GB (2x8GB) 3200, KF432C16BBK2/16 |
| GPU | Gigabyte GeForce RTX 4070 WINDFORCE OC 12G, 261 mm, 200 W |
| PSU | Corsair RM750e 750 W ATX |
| Case | Fractal Design Pop Air Black Solid |
| Cooler | DeepCool AK400 |

Build B (AMD/platform DDR5):

| Category | Part |
| --- | --- |
| CPU | AMD Ryzen 5 7600 (`AM5`, TDP 65 W, no published max power or PPT row, iGPU) |
| Motherboard | MSI PRO B650M-A WIFI (`AM5`, DDR5, 4 slots, 256 GB max, Micro-ATX) |
| RAM | Kingston FURY Beast DDR5 32GB (2x16GB) 6000 CL36, KF560C36BBE2K2-32 |
| GPU | Gigabyte GeForce RTX 4060 WINDFORCE OC 8G, 192 mm, 115 W |
| PSU | Corsair RM750e 750 W ATX (shared) |
| Case | Fractal Design Pop Air Black Solid (shared) |
| Cooler | DeepCool AK400 (shared) |

Key verified values:

- Fractal Pop Air: supports ATX, Micro-ATX and Mini-ITX; max GPU length 405 mm with front fan mounted; max cooler height 170 mm; ATX PSU; radiator support 120/240/280.
- DeepCool AK400: supports LGA1700, AM5 and AM4; 155 mm tall; rated up to 220 W; air cooler, no radiator.
- Corsair RM750e: 750 W, ATX.

### Unverified remainder

These parts have `verified: false` and null compatibility fields. They exist to exercise the unknown-value warning path.

- be quiet! Pure Rock 2 Black: manufacturer page redirected to a Downloads page on both attempts, so no specs were obtained.
- ARCTIC Liquid Freezer III 360: name only, from the raw dataset. All compatibility fields are unknown.

## Ruled decisions

- Demo builds use only the parts above. Shared parts (PSU, case, cooler) count once.
- BIOS compatibility is display-only (`biosWarning`). No Milestone 1 rule reads it.
- Unverified parts produce `fail` with `confidence: "unverified"` and the UI label "Likely incompatible (data not hand-checked)".
- PSU estimate: `CPU(maxPowerDrawW ?? tdpW) + GPU(powerDrawW ?? tdpW or 0) + 75 W`. Below `estimate * 1.3` but at or above `estimate` is a warning; below `estimate` is a fail. A TDP fallback must say "based on TDP, actual draw may be higher".
- CPU power versus cooler rating: above the cooler rating is a warning, never a hard fail; unknown is a warning.
- GPU/iGPU viability: no GPU and iGPU true is a pass; false or unknown is a warning; GPU selected is skipped.
- Not checked in Milestone 1: RAM speed, GPU power connectors, PSU efficiency or connectors, RAM height versus air cooler clearance. The radiator rule applies to AIO coolers only.
- No `npm audit fix`.

## Verification status

- `npm run test`: 34 of 34 tests pass (8 data validation, 26 compatibility rules).
- `npm run build`: static export succeeds.
- Exported `out/` served locally under `/pcbuild`: index, JS and CSS all return HTTP 200.
- Platform enums limited to AM4, AM5 and LGA1700.

## Known limitations and next steps

- The UI is minimal by design. No visual polish yet.
- No prices are shown. All price fields are null.
- Unverified parts have no compatibility data by design.
- The site is live at `https://kevion-cell.github.io/pcbuild/`; pushes to `master` redeploy automatically.

Planned next checkpoints:

1. Milestone 2: AI recommender and parts sourcing, only when requested.
