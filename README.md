# SE Amorteringskrav Calc

An offline-first Swedish mortgage amortization and interest tax relief calculator built for [Finansinspektionen](https://www.fi.se/en/our-registers/amortisation-requirements/) (*Amorteringskrav*, FFFS 2016:16 / FFFS 2018:3) and Skatteverket (*Ränteavdrag*) rules. 100% local in your browser — no accounts, no tracking of inputs, and works offline as a single HTML file.

## Features

- **Mandatory Amortization Rules (FFFS 2016:16 & FFFS 2018:3)**:
  - **Loan-to-Value (LTV / *Belåningsgrad*)**: `1%/yr` when `> 50%` up to `70%`, `2%/yr` when `> 70%`, and a warning badge when exceeding Sweden's `85%` mortgage cap (*bolånetak*).
  - **Debt-to-Income (DTI / *Skuldkvot*)**: `+1%/yr` extra amortization when total mortgage exceeds `4.5×` gross annual household income (up to `3%/yr` total).
  - **Exemptions & Extra Payments**: Collapsed section for 5-year *nyproduktion* (new build) exemption, voluntary extra monthly amortization, and UTC-safe milestone date projection (`Date.UTC`).
- **Interest Tax Relief (*Ränteavdrag*)**:
  - Computes `30%` tax reduction on annual mortgage interest up to `100,000 SEK` per borrower (`200,000 SEK` for 2 borrowers), and `21%` above that threshold, using exact integer *öre* arithmetic with zero rounding drift.
- **Bilingual (`sv` / `en`) & A4 Print**:
  - Full Swedish (`sv`) and English (`en`) UI (other browser languages fall back to `en`), quick Swedish scenario presets with Undo toast, `#fragment` scenario sharing, and clean A4 summary printing (`@media print`).

## Disclaimer

For local calculation and reference only — not formal legal, tax, or financial advice. Based on 2025–2026 rules from Finansinspektionen (FFFS 2016:16, FFFS 2018:3) and Skatteverket.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/se-bolan-amortering/`. The request excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node ../webapp-kit/tools/stability-lint.mjs se-bolan-amortering --strict
node ../webapp-kit/tools/stability-smoke.mjs se-bolan-amortering
node tools/preview.mjs
```

Browse all tools at [TaiOne Web Apps](https://peterkuo.github.io/webApps/).

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
