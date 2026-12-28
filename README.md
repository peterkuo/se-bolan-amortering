# SE Amorteringskrav Calc

[Open the app](https://peterkuo.github.io/se-bolan-amortering/)

Offline Swedish mortgage calculator. [Act 2026:226](https://data.riksdagen.se/dokument/sfs-2026-226.html).

## Features

- **Mandatory Amortization Rules (SFS 2026:226)**:
  - **Loan-to-Value (LTV / *Belåningsgrad*)**: `1%/yr` when `> 50%` up to `70%`, `2%/yr` when `> 70%`, and a warning badge when exceeding the applicable cap (purchase 90%, top-up 80% from April 2026) (*bolånetak*).
  - From 1 April 2026 the extra 1% above 4.5× income no longer applies to new borrowing. Existing terms require agreement with the bank. Use an earlier month for the 2018–March 2026 model (85% cap).
  - **Exemptions & Extra Payments**: Collapsed section for 5-year *nyproduktion* (new build) exemption, voluntary extra monthly amortization, and UTC-safe milestone date projection (`Date.UTC`).
- **Interest Tax Relief (*Ränteavdrag*)**:
  - Computes `30%` tax reduction on annual mortgage interest up to `100,000 SEK` per borrower (`200,000 SEK` for 2 borrowers), and `21%` above that threshold, using exact integer *öre* arithmetic with zero rounding drift.
- **Bilingual (`sv` / `en`) & A4 Print**:
  - Full Swedish (`sv`) and English (`en`) UI (other browser languages fall back to `en`), quick Swedish scenario presets with Undo toast, `#fragment` scenario sharing, and clean A4 summary printing (`@media print`).

## Disclaimer

For local calculation and reference only — not formal legal, tax, or financial advice. The first month and the first year use outstanding principal. Tax relief assumes sufficient tax capacity and no other capital income.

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
