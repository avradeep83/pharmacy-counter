// Allow Kin Desk's real address to read this counter's record.
//
//   node tools/set-origin.mjs https://kin-desk.vercel.app
//
// The bridge shares one read with the exact origins in CALLERS. Until this site lists
// Kin Desk's origin, the desk's read is refused, which is the point: this is one patient's
// medicine list, not a public page.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const next = (process.argv[2] || "").replace(/\/$/, "");
if (!/^https?:\/\/[^/]+$/.test(next)) {
  console.error("Usage: node tools/set-origin.mjs https://your-kin-desk-project.vercel.app");
  process.exit(1);
}

const path = ROOT + "bridge/bridge-actions.js";
const before = readFileSync(path, "utf8");
const found = before.match(/static CALLERS = \[([^\]]*)\]/);
if (!found) {
  console.error("Could not find CALLERS in bridge/bridge-actions.js. Edit it by hand.");
  process.exit(1);
}
const after = before.replace(found[0], `static CALLERS = ["${next}"]`);
writeFileSync(path, after);
console.log(`  bridge/bridge-actions.js: CALLERS = ["${next}"]`);
console.log("");
console.log("Done. Now run the checks:");
console.log("  node tools/check.mjs");
console.log('  node --test "tests/*.test.mjs"');
