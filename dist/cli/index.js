#!/usr/bin/env node
import {
  __require,
  analyzeSavings,
  toTOONText
} from "../chunk-ZESSEIA3.js";

// toon-optimizer/cli/toon.ts
var fs = __require("fs");
var path = __require("path");
function printHelp() {
  console.log(`toon - TOON Optimizer CLI

Usage:
  toon convert <file> [--output <outFile>] [--threshold 0.2] [--replace]
  toon analyze <file> [--provider openai] [--model gpt-4o-mini]
  toon watch <dir> --auto-convert
`);
}
function getArg(flag, fallback) {
  const argv = globalThis.process?.argv ?? [];
  const idx = argv.indexOf(flag);
  if (idx >= 0 && idx + 1 < argv.length) return argv[idx + 1];
  return fallback;
}
async function main() {
  const argv = globalThis.process?.argv ?? [];
  const cmd = argv[2];
  if (!cmd || cmd === "--help" || cmd === "-h") return printHelp();
  if (cmd === "convert") {
    const file = argv[3];
    if (!file) return printHelp();
    const st = fs.statSync(path.resolve(file));
    if (st.size > 100 * 1024 * 1024) {
      console.error("Refusing to convert files larger than 100MB by default.");
      (globalThis.process?.exit ?? (() => {
      }))(2);
    }
    const content = fs.readFileSync(path.resolve(file), "utf8");
    const json = JSON.parse(content);
    const toon = toTOONText(json);
    const outPath = getArg("--output", file.replace(/\.json$/i, ".toon"));
    fs.writeFileSync(path.resolve(outPath), toon);
    console.log(`Wrote ${outPath}`);
    return;
  }
  if (cmd === "analyze") {
    const file = argv[3];
    if (!file) return printHelp();
    const provider = getArg("--provider", "openai");
    const model = getArg("--model", "gpt-4o-mini");
    const concise = argv.includes("--summary");
    const content = fs.readFileSync(path.resolve(file), "utf8");
    const json = JSON.parse(content);
    const result = analyze(json, provider, model, concise);
    console.log(result);
    return;
  }
  if (cmd === "watch") {
    console.log("Watch mode prototype not implemented in this environment.");
    return;
  }
  printHelp();
}
function analyze(data, provider, model, concise) {
  return analyzeSavings(data, {
    cost: { provider, model },
    conciseSummary: concise
  });
}
main().catch((e) => {
  console.error(e);
  (globalThis.process?.exit ?? (() => {
  }))(1);
});
//# sourceMappingURL=index.js.map