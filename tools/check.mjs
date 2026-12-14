// Check this site's published bundle without a browser: the manifest, the network file,
// the discovery files and the action bridge must all agree with each other.
//
//   node tools/check.mjs
//
// Exits 0 and prints OK when every check passes, 1 with the reason when one does not.
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const problems = [];
const ok = [];

function read(relative) {
  const path = ROOT + relative;
  if (!existsSync(path)) {
    problems.push(`${relative} is missing.`);
    return null;
  }
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    problems.push(`${relative} is not valid JSON: ${error.message}`);
    return null;
  }
}

const manifest = read("agent-manifest.json");
const discovery = read(".well-known/nsdeploy.json");
const discoveryAgent = read(".well-known/nsdeploy-agent.json");
const mcp = read("agent-mcp.json");
const bridgeManifest = read("bridge/agent-manifest.json");
const links = read("links.json");

if (manifest) {
  const network = manifest.networks?.[0];
  if (!network?.name) problems.push("agent-manifest.json names no network.");
  if (manifest.llm_router?.mock) problems.push("llm_router.mock is true: the site would run a scripted model.");
  if (!Array.isArray(manifest.allowed_peers)) problems.push("allowed_peers must be a list.");

  if (network?.name) {
    const file = `${network.name}.network.json`;
    const published = read(file);
    if (published) {
      const tools = published.tools || [];
      const front = tools.find((tool) => tool.name === network.front_man);
      if (!front) problems.push(`${file} has no agent called ${network.front_man}, the manifest's front_man.`);
      if (front && !String(published.metadata?.description || "").trim()) {
        problems.push(`${file} has no metadata.description, which a caller reads first.`);
      }
      if (!String(network.description || "").trim()) {
        problems.push("agent-manifest.json gives the network no description.");
      }
      if (front && JSON.stringify(published.metadata?.sample_queries) !== JSON.stringify(network.sample_queries)) {
        problems.push("sample_queries in the network file differ from the manifest's.");
      }
      // Every action the manifest lists must be a tool of some agent, as website_<name>.
      const listed = manifest.actions?.agentTools || [];
      for (const action of listed) {
        const used = tools.some((tool) => (tool.tools || []).includes(`website_${action}`));
        if (!used) problems.push(`action ${action} is in actions.agentTools but no agent lists website_${action}.`);
      }
      for (const tool of tools) {
        for (const entry of tool.tools || []) {
          if (entry.startsWith("website_") && !listed.includes(entry.slice("website_".length))) {
            problems.push(`${tool.name} lists ${entry}, which is not in actions.agentTools.`);
          }
        }
      }
      ok.push(`${file}: ${tools.length} agent(s), front_man ${network.front_man}`);
    }
  }

  if (manifest.actions) {
    if (manifest.actions.bridge !== "./bridge/action-bridge.html") {
      problems.push('actions.bridge must be "./bridge/action-bridge.html".');
    }
    if (!existsSync(ROOT + "bridge/action-bridge.html")) problems.push("bridge/action-bridge.html is missing.");
    if (bridgeManifest?.actions?.module) {
      ok.push(`bridge manifest present, sharing ${bridgeManifest.actions.module}`);
    }
  }

  if (discovery && !(discovery.exports || []).some((entry) => entry.network === manifest.networks?.[0]?.name)) {
    problems.push(".well-known/nsdeploy.json does not export this site's network.");
  }
  if (discoveryAgent && discoveryAgent.network !== manifest.networks?.[0]?.name) {
    problems.push(".well-known/nsdeploy-agent.json does not name the same network as the manifest.");
  }
  if (mcp && mcp.network !== manifest.networks?.[0]?.name) {
    problems.push("agent-mcp.json does not name the same network as the manifest.");
  }
  if (links && !Object.hasOwn(links.networks || {}, manifest.networks?.[0]?.name || "")) {
    problems.push("links.json does not list this site's own network.");
  }
  if (discovery && discoveryAgent && mcp && links) ok.push("discovery files, MCP file and links.json agree with the manifest");
}

// This site's own wiring: the bridge must share the record read, with at least one caller.
const bridgeSource = readFileSync(ROOT + "bridge/bridge-actions.js", "utf8");
if (!bridgeSource.includes('name: "get_prescription_status"')) {
  problems.push("the bridge does not register get_prescription_status.");
}
const callers = bridgeSource.match(/static CALLERS = \[([^\]]*)\]/)?.[1] || "";
if (!/https?:\/\//.test(callers)) {
  problems.push("the bridge allows no calling site, so no desk could read this record.");
} else {
  ok.push(`the bridge shares get_prescription_status with ${callers.trim()}`);
}
const record = read("data/status.json");
if (record && record.demo !== true) problems.push("data/status.json must be marked as a demo record.");
if (record && record.record && record.record.dispensed) ok.push(`the demo record holds ${record.record.dispensed.length} medicines and ${(record.record.labs || []).length} lab tests`);

if (problems.length) {
  console.error("Bundle check failed:");
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}
for (const line of ok) console.log(`  ${line}`);
console.log("OK: the bundle is consistent.");
