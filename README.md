# CurdBatch

CurdBatch is an early-stage, open-source batch formulation tool for small
curd makers, dairy students and training labs in India.

It turns milk test results into practical batch decisions:

- Milk standardization by Pearson-square blending
- SNF estimation from corrected lactometer reading (CLR) and fat
- Skim milk powder required to raise SNF for a curd batch
- FSSAI milk-class reference check
- On-device batch notes

The first version is a static web app. It needs no account and stores batch
notes only in the user's browser.

Website: <https://curdbatch.site>  
Contact: <founder@curdbatch.site>

## Why this exists

Small processors often receive fat, CLR or SNF values and then use paper
charts or manual arithmetic to decide how to standardize a batch. A small
calculation error can change texture, yield, cost and compliance. CurdBatch
puts the test, standardization, compliance reference and batch record in one
simple workflow.

## Run locally

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Test the calculations

```bash
node tests/calc.test.mjs
```

## Calculation notes

- Percentages are by mass (w/w).
- Pearson-square blending is exact for two streams and one component when
  the target lies between the two stream values.
- SNF formula constants differ between dairies and unions. CurdBatch offers
  common presets and asks the user to select the formula their dairy uses.
- Powder calculations use the SNF and fat values from the powder label or
  specification.
- FSSAI values are reference values and must be verified against the current
  standards before a compliance decision.

## Roadmap

1. AI batch assistant that converts milk test results and operator notes into
   standardization steps and a printable batch sheet in English and Tamil.
2. Curd yield and batch-cost planner using each processor's own prices.
3. Optional shared lab notebook for student teams and small plants.
4. Troubleshooting guides for weak set, whey separation, acidity and texture
   defects, clearly separated from laboratory confirmation.

## Status

Working prototype, started 31 December 2026. The calculators and batch notes
work today. The AI assistant is planned and is not yet live.

## Licence

MIT. See [LICENSE](LICENSE).
