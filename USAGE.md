# Using the PC Build Compatibility Checker

Live site: https://kevion-cell.github.io/pcbuild/

## Quick start

1. Open the site in a browser.
2. Pick parts from the seven dropdowns: CPU, motherboard, RAM, GPU, power supply, case and cooler. Leave a part as "None" to check only what you have selected.
3. Or press "Load Build A (Intel)" or "Load Build B (AMD)" to load a complete example build.
4. Results update as soon as a part changes. "Clear" resets every dropdown.

## Reading the results

Each row is one compatibility rule with a colored badge:

- **Pass** (green): the parts are compatible for that rule.
- **Warning** (amber): something is unknown or tight. Examples: a spec is missing, the PSU covers the estimate but not the recommended headroom, or the CPU may be too hot for the cooler.
- **Fail** (red): a real mismatch or limit. Examples: CPU socket does not match the motherboard, RAM type is wrong, or the GPU is too long for the case.
- **Skipped** (gray): not enough parts are selected, or the rule does not apply. For example, the radiator check is skipped for an air cooler.

Every row includes a short reason.

Confidence notes:

- "Verified data": the involved parts were checked against manufacturer spec pages.
- "Data not hand-checked": the part specs were not verified. Treat the result as likely, not certain. A red row then shows "Likely incompatible (data not hand-checked)".

Parts marked "(unverified)" in the dropdowns have no hand-checked specs. Selecting them usually produces warnings instead of hard answers.

## Power estimate

The rough estimate is CPU power + GPU power + 75 W for the rest of the system. The recommended PSU size adds 30 percent headroom. If a number is based on TDP, the note says the actual draw may be higher.

## What is not checked yet

- RAM speed versus motherboard support
- GPU power connectors versus the PSU
- PSU connectors and efficiency
- RAM height versus air cooler clearance
- BIOS version support

## Data notes

- Prices are not shown yet.
- The seed data covers only AM4, AM5 and LGA1700 platforms.
- Unknown specs always produce a warning. The checker never guesses a value.
