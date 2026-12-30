import {
  checkMilkClass,
  pearsonBlend,
  powderForSnf,
  snfFromClr,
} from "./calc.js";

const fmt = (value, digits = 2) =>
  Number(value).toLocaleString("en-IN", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });

function bindCalculator(formId, resultId, calculate) {
  const form = document.querySelector(`#${formId}`);
  const result = document.querySelector(`#${resultId}`);
  if (!form || !result) return;

  const run = () => {
    try {
      result.classList.remove("error");
      result.textContent = calculate(new FormData(form));
    } catch (error) {
      result.classList.add("error");
      result.textContent = error.message;
    }
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    run();
  });
  form.addEventListener("input", run);
  run();
}

bindCalculator("pearson-form", "pearson-result", (data) => {
  const result = pearsonBlend({
    highPercent: data.get("high"),
    lowPercent: data.get("low"),
    targetPercent: data.get("target"),
    batchKg: data.get("batch"),
  });
  return [
    `Higher-fat stream: ${fmt(result.highKg)} kg`,
    `Lower-fat stream: ${fmt(result.lowKg)} kg`,
    `Check: ${fmt(result.checkPercent)}% fat`,
  ].join("\n");
});

bindCalculator("snf-form", "snf-result", (data) => {
  const result = snfFromClr({
    clr: data.get("clr"),
    fatPercent: data.get("fat"),
    formula: data.get("formula"),
  });
  return [
    `Estimated SNF: ${fmt(result.snfPercent)}%`,
    `Total solids: ${fmt(result.totalSolidsPercent)}%`,
    `Specific gravity: ${fmt(result.specificGravity, 3)}`,
  ].join("\n");
});

bindCalculator("powder-form", "powder-result", (data) => {
  const result = powderForSnf({
    milkKg: data.get("milk"),
    currentSnfPercent: data.get("currentSnf"),
    targetSnfPercent: data.get("targetSnf"),
    powderSnfPercent: data.get("powderSnf"),
    currentFatPercent: data.get("currentFat"),
    powderFatPercent: data.get("powderFat"),
  });
  return [
    `Powder to add: ${fmt(result.powderKg)} kg`,
    `Final batch: ${fmt(result.finalKg)} kg`,
    `Final fat: ${fmt(result.finalFatPercent)}%`,
    `Check SNF: ${fmt(result.checkSnfPercent)}%`,
  ].join("\n");
});

bindCalculator("fssai-form", "fssai-result", (data) => {
  const result = checkMilkClass({
    classKey: data.get("classKey"),
    fatPercent: data.get("fat"),
    snfPercent: data.get("snf"),
  });
  const fatRule =
    result.standard.maxFatPercent !== undefined
      ? `fat must be ≤ ${fmt(result.standard.maxFatPercent)}%`
      : `fat must be ≥ ${fmt(result.standard.minFatPercent)}%`;
  return [
    `${result.standard.label}: ${result.pass ? "meets the reference values" : "does not meet the reference values"}`,
    `Fat ${fmt(result.fat)}% (${fatRule}) — ${result.fatPass ? "pass" : "fail"}`,
    `SNF ${fmt(result.snf)}% (must be ≥ ${fmt(result.standard.minSnfPercent)}%) — ${result.snfPass ? "pass" : "fail"}`,
  ].join("\n");
});

const STORAGE_KEY = "curdbatch.batchNotes.v1";
const batchForm = document.querySelector("#batch-form");
const batchList = document.querySelector("#batch-list");

function loadBatches() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveBatches(batches) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(batches));
}

function renderBatches() {
  const batches = loadBatches();
  batchList.replaceChildren();

  if (batches.length === 0) {
    const empty = document.createElement("p");
    empty.className = "small";
    empty.textContent = "No batch notes saved yet.";
    batchList.append(empty);
    return;
  }

  for (const batch of batches) {
    const item = document.createElement("article");
    item.className = "batch-item";

    const content = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = batch.name;
    const note = document.createElement("p");
    note.textContent = batch.note;
    const time = document.createElement("time");
    time.dateTime = batch.createdAt;
    time.textContent = new Date(batch.createdAt).toLocaleString("en-IN");
    content.append(title, note, time);

    const remove = document.createElement("button");
    remove.className = "delete-button";
    remove.type = "button";
    remove.textContent = "Delete";
    remove.addEventListener("click", () => {
      saveBatches(loadBatches().filter((entry) => entry.id !== batch.id));
      renderBatches();
    });

    item.append(content, remove);
    batchList.append(item);
  }
}

batchForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(batchForm);
  const batches = loadBatches();
  batches.unshift({
    id: crypto.randomUUID(),
    name: String(data.get("name")).trim(),
    note: String(data.get("note")).trim(),
    createdAt: new Date().toISOString(),
  });
  saveBatches(batches);
  batchForm.reset();
  renderBatches();
});

renderBatches();
