import assert from "node:assert/strict";
import {
  checkMilkClass,
  pearsonBlend,
  powderForSnf,
  round,
  snfFromClr,
} from "../calc.js";

// Pearson square worked example:
// 1,000 kg at 3.0% from 4.5% milk and 0.1% skim milk.
const blend = pearsonBlend({
  highPercent: 4.5,
  lowPercent: 0.1,
  targetPercent: 3.0,
  batchKg: 1000,
});
assert.equal(round(blend.highKg, 1), 659.1);
assert.equal(round(blend.lowKg, 1), 340.9);
assert.equal(round(blend.checkPercent, 4), 3);

// BIS-form SNF example: CLR 28 and fat 4.0% gives 8.44% SNF.
const snf = snfFromClr({ clr: 28, fatPercent: 4.0, formula: "bis" });
assert.equal(round(snf.snfPercent), 8.44);
assert.equal(round(snf.totalSolidsPercent), 12.44);
assert.equal(round(snf.specificGravity, 3), 1.028);

// Raise 100 kg milk from 8.5% to 10.5% SNF with 96% SNF powder.
const fortified = powderForSnf({
  milkKg: 100,
  currentSnfPercent: 8.5,
  targetSnfPercent: 10.5,
  powderSnfPercent: 96,
  currentFatPercent: 3.0,
  powderFatPercent: 0,
});
assert.equal(round(fortified.powderKg, 3), 2.339);
assert.equal(round(fortified.checkSnfPercent, 4), 10.5);
assert.ok(fortified.finalFatPercent < 3.0);

// FSSAI class checks.
assert.equal(
  checkMilkClass({ classKey: "toned", fatPercent: 3.0, snfPercent: 8.5 }).pass,
  true,
);
assert.equal(
  checkMilkClass({ classKey: "cow", fatPercent: 3.2, snfPercent: 8.2 }).pass,
  false,
);
assert.equal(
  checkMilkClass({ classKey: "skimmed", fatPercent: 0.5, snfPercent: 8.7 }).pass,
  true,
);

// Invalid target outside the two streams must fail loudly.
assert.throws(
  () =>
    pearsonBlend({
      highPercent: 4.5,
      lowPercent: 0.1,
      targetPercent: 5,
      batchKg: 100,
    }),
  /between/,
);

console.log("All CurdBatch calculation tests passed.");
