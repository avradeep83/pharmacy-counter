// Checks the pharmacy counter's own record reader, which both its page and its action
// bridge call. The record is read from the published file, so the test needs no browser.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const RECORD_PATH = fileURLToPath(new URL("../data/status.json", import.meta.url));
const RECORD = JSON.parse(readFileSync(RECORD_PATH, "utf8"));

globalThis.fetch = async (url) => ({
  ok: true,
  status: 200,
  json: async () => JSON.parse(readFileSync(fileURLToPath(url), "utf8")),
});

const { Counter } = await import("../app.js");

test("the published record is the fictional demo case", () => {
  assert.equal(RECORD.demo, true);
  assert.equal(RECORD.record.case_ref, "KD-7F3A");
  assert.ok(RECORD.record.dispensed.length >= 4);
  assert.ok(RECORD.note.toLowerCase().includes("fictional"));
});

test("the counter answers for its own case reference", async () => {
  const result = await Counter.page.prescriptionStatus({ case_ref: "KD-7F3A" });
  assert.equal(result.ok, true);
  assert.equal(result.case_ref, "KD-7F3A");
  assert.equal(result.as_of, "2026-12-14");
  assert.equal(result.pharmacy.name, "Ballygunge Pharmacy");
  assert.ok(result.dispensed.some((m) => m.name === "Telma 40"));
  assert.ok(Array.isArray(result.labs) && result.labs.length === 2);
});

test("the counter refuses another case instead of answering for it", async () => {
  const result = await Counter.page.prescriptionStatus({ case_ref: "KD-0000" });
  assert.equal(result.ok, false);
  assert.match(result.reason, /no record for case KD-0000/);
});

test("every medicine carries the dates and stock flag a check needs", async () => {
  const result = await Counter.page.prescriptionStatus({});
  for (const medicine of result.dispensed) {
    assert.match(medicine.last_filled, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(medicine.next_refill, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(typeof medicine.days_supply, "number");
    assert.equal(typeof medicine.in_stock, "boolean");
    assert.ok(medicine.molecule, `${medicine.name} needs a molecule for the duplicate check`);
  }
});
