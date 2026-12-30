// CurdBatch calculation core.
// All percentages are % by mass (w/w) unless stated otherwise.

function finiteNumber(value, label) {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    throw new Error(`${label} must be a number.`);
  }
  return number;
}

function percent(value, label, { allowZero = true } = {}) {
  const number = finiteNumber(value, label);
  const lowerOk = allowZero ? number >= 0 : number > 0;
  if (!lowerOk || number > 100) {
    throw new Error(`${label} must be between ${allowZero ? 0 : ">0"} and 100%.`);
  }
  return number;
}

function positive(value, label) {
  const number = finiteNumber(value, label);
  if (number <= 0) throw new Error(`${label} must be greater than zero.`);
  return number;
}

/**
 * Pearson-square blending of two streams to one target component.
 * Example: blend 4.5% fat milk with 0.1% fat skim milk to make
 * 1,000 kg of 3.0% fat milk.
 */
export function pearsonBlend({ highPercent, lowPercent, targetPercent, batchKg }) {
  const high = percent(highPercent, "Higher-fat stream");
  const low = percent(lowPercent, "Lower-fat stream");
  const target = percent(targetPercent, "Target");
  const batch = positive(batchKg, "Batch size");

  if (!(low < target && target < high)) {
    throw new Error("Target must be between the lower and higher stream values.");
  }

  const highParts = target - low;
  const lowParts = high - target;
  const totalParts = high - low;
  const highKg = (batch * highParts) / totalParts;
  const lowKg = batch - highKg;
  const checkPercent = (highKg * high + lowKg * low) / batch;

  return { highKg, lowKg, highParts, lowParts, totalParts, checkPercent };
}

export const SNF_FORMULAS = {
  bis: {
    label: "BIS / common Indian form",
    fatFactor: 0.25,
    constant: 0.44,
  },
  common: {
    label: "Common Richmond-type form",
    fatFactor: 0.21,
    constant: 0.36,
  },
  richmond: {
    label: "Richmond original form",
    fatFactor: 0.2,
    constant: 0.14,
  },
};

/**
 * Estimate SNF from corrected lactometer reading (CLR) and fat.
 * Formula variants are used by different dairies/unions, so the caller
 * chooses the preset adopted by their own dairy.
 */
export function snfFromClr({ clr, fatPercent, formula = "bis" }) {
  const correctedReading = positive(clr, "CLR");
  const fat = percent(fatPercent, "Fat");
  const selected = SNF_FORMULAS[formula];
  if (!selected) throw new Error("Choose a valid SNF formula.");

  const snfPercent =
    correctedReading / 4 + selected.fatFactor * fat + selected.constant;
  const totalSolidsPercent = snfPercent + fat;
  const specificGravity = 1 + correctedReading / 1000;

  return {
    snfPercent,
    totalSolidsPercent,
    specificGravity,
    formula: selected,
  };
}

/**
 * Skim milk powder (SMP) needed to raise SNF by mass balance.
 * powderSnfPercent should come from the powder specification/label.
 * The result also shows the final fat after powder addition.
 */
export function powderForSnf({
  milkKg,
  currentSnfPercent,
  targetSnfPercent,
  powderSnfPercent = 96,
  currentFatPercent = 0,
  powderFatPercent = 0,
}) {
  const milk = positive(milkKg, "Milk quantity");
  const currentSnf = percent(currentSnfPercent, "Current SNF", { allowZero: false });
  const targetSnf = percent(targetSnfPercent, "Target SNF", { allowZero: false });
  const powderSnf = percent(powderSnfPercent, "Powder SNF", { allowZero: false });
  const currentFat = percent(currentFatPercent, "Current fat");
  const powderFat = percent(powderFatPercent, "Powder fat");

  if (targetSnf <= currentSnf) {
    throw new Error("Target SNF must be higher than current SNF.");
  }
  if (powderSnf <= targetSnf) {
    throw new Error("Powder SNF must be higher than the target SNF.");
  }

  const powderKg = (milk * (targetSnf - currentSnf)) / (powderSnf - targetSnf);
  const finalKg = milk + powderKg;
  const finalFatPercent =
    (milk * currentFat + powderKg * powderFat) / finalKg;
  const checkSnfPercent =
    (milk * currentSnf + powderKg * powderSnf) / finalKg;

  return { powderKg, finalKg, finalFatPercent, checkSnfPercent };
}

// FSSAI milk classes, all-India values in the dairy standards compendium
// version dated 07.05.2025. Verify against the current FSSAI text before
// using this for a compliance decision.
export const FSSAI_MILK_CLASSES = {
  buffalo: { label: "Buffalo milk", minFatPercent: 5.0, minSnfPercent: 9.0 },
  cow: { label: "Cow milk", minFatPercent: 3.2, minSnfPercent: 8.3 },
  mixed: { label: "Mixed milk", minFatPercent: 4.5, minSnfPercent: 8.5 },
  standardised: {
    label: "Standardised milk",
    minFatPercent: 4.5,
    minSnfPercent: 8.5,
  },
  toned: { label: "Toned milk", minFatPercent: 3.0, minSnfPercent: 8.5 },
  doubleToned: {
    label: "Double toned milk",
    minFatPercent: 1.3,
    minSnfPercent: 9.0,
  },
  fullCream: { label: "Full cream milk", minFatPercent: 6.0, minSnfPercent: 9.0 },
  skimmed: {
    label: "Skimmed milk",
    maxFatPercent: 0.5,
    minSnfPercent: 8.7,
  },
};

export function checkMilkClass({ classKey, fatPercent, snfPercent }) {
  const standard = FSSAI_MILK_CLASSES[classKey];
  if (!standard) throw new Error("Choose a valid milk class.");
  const fat = percent(fatPercent, "Fat");
  const snf = percent(snfPercent, "SNF");

  const fatPass =
    standard.maxFatPercent !== undefined
      ? fat <= standard.maxFatPercent
      : fat >= standard.minFatPercent;
  const snfPass = snf >= standard.minSnfPercent;

  return {
    standard,
    fat,
    snf,
    fatPass,
    snfPass,
    pass: fatPass && snfPass,
  };
}

export function round(value, digits = 2) {
  return Number(Number(value).toFixed(digits));
}
