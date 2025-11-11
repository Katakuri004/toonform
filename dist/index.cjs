"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// toon-optimizer/index.ts
var toon_optimizer_exports = {};
__export(toon_optimizer_exports, {
  AnthropicTokenizer: () => AnthropicTokenizer,
  GoogleTokenizer: () => GoogleTokenizer,
  NaiveCharTokenizer: () => NaiveCharTokenizer,
  OpenAITokenizer: () => OpenAITokenizer,
  analyzeSavings: () => analyzeSavings,
  fromTOON: () => fromTOONText,
  getDefaultTokenizer: () => getDefaultTokenizer,
  restore: () => restore,
  smartConvert: () => smartConvert,
  streamTOON: () => streamTOON,
  toTOON: () => toTOONText
});
module.exports = __toCommonJS(toon_optimizer_exports);

// toon-optimizer/core/wrapper.ts
var import_toon = require("@toon-format/toon");
function toTOONText(data, _opts) {
  return (0, import_toon.encode)(data);
}
function fromTOONText(toonText) {
  return (0, import_toon.decode)(toonText);
}

// toon-optimizer/utils/tokenizer.ts
var NaiveCharTokenizer = class {
  avgCharsPerToken;
  constructor(avgCharsPerToken = 4) {
    this.avgCharsPerToken = Math.max(1, avgCharsPerToken);
  }
  countTokens(text) {
    return Math.max(0, Math.ceil((text?.length ?? 0) / this.avgCharsPerToken));
  }
};
var OpenAITokenizer = class {
  fallback;
  constructor() {
    this.fallback = new NaiveCharTokenizer(3.6);
  }
  countTokens(text, _model) {
    return this.fallback.countTokens(text);
  }
};
var AnthropicTokenizer = class {
  fallback = new NaiveCharTokenizer(3.8);
  countTokens(text, _model) {
    return this.fallback.countTokens(text);
  }
};
var GoogleTokenizer = class {
  fallback = new NaiveCharTokenizer(3.7);
  countTokens(text, _model) {
    return this.fallback.countTokens(text);
  }
};
function getDefaultTokenizer(provider) {
  switch (provider) {
    case "openai":
      return new OpenAITokenizer();
    case "anthropic":
      return new AnthropicTokenizer();
    case "google":
      return new GoogleTokenizer();
    default:
      return new NaiveCharTokenizer();
  }
}

// toon-optimizer/core/analyzer.ts
var import_toon3 = require("@toon-format/toon");

// toon-optimizer/core/heuristics.ts
function analyzeStructure(data) {
  let maxDepth = 0;
  let arrayCount = 0;
  const depthThreshold = 3;
  function depth(v, d) {
    if (d > maxDepth) maxDepth = d;
    if (v && typeof v === "object") {
      if (Array.isArray(v)) {
        arrayCount++;
        for (const it of v) depth(it, d + 1);
      } else {
        for (const k of Object.keys(v)) depth(v[k], d + 1);
      }
    }
  }
  depth(data, 0);
  let verdict = "mixed";
  let reason = "Mixed structure.";
  let rowCount = 0;
  let keyConsistency = 0;
  if (Array.isArray(data) && data.every((r) => r && typeof r === "object" && !Array.isArray(r))) {
    const rows = data;
    rowCount = rows.length;
    const keyCounts = /* @__PURE__ */ new Map();
    const rowKeySets = [];
    for (const r of rows) {
      const keys = Object.keys(r).sort();
      rowKeySets.push(keys);
      for (const k of keys) keyCounts.set(k, (keyCounts.get(k) ?? 0) + 1);
    }
    const commonKeys = [...keyCounts.entries()].filter(([, c]) => c >= Math.ceil(rows.length * 0.8)).map(([k]) => k).sort();
    let stable = 0;
    for (const ks of rowKeySets) {
      if (arrayEqual(ks, commonKeys)) stable++;
    }
    keyConsistency = rows.length === 0 ? 0 : stable / rows.length;
    if (commonKeys.length > 0 && keyConsistency >= 0.8) {
      verdict = "tabular";
      reason = "Array of objects with consistent keys.";
    } else {
      verdict = "mixed";
      reason = "Array of objects but key sets vary between rows.";
    }
  } else {
    if (maxDepth > 3) {
      verdict = "deeply_nested";
      reason = `Deep nesting detected (max depth ${maxDepth}).`;
    } else {
      verdict = "non_tabular";
      reason = "Data is not an array of objects suitable for tabular encoding.";
    }
  }
  return {
    maxDepth,
    arrayCount,
    rowCount,
    keyConsistency,
    verdict,
    reason,
    depthThreshold,
    exceededBy: Math.max(0, maxDepth - depthThreshold)
  };
}
function arrayEqual(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

// toon-optimizer/utils/cost.ts
var import_toon2 = require("@toon-format/toon");
var DEFAULT_PRICING = {
  // per 1M tokens cost defaults (illustrative; users should override)
  "openai:gpt-4o": { input: 5, output: 15 },
  "openai:gpt-4o-mini": { input: 0.15, output: 0.6 },
  "anthropic:claude-3-5-sonnet": { input: 3, output: 15 },
  "google:gemini-1.5-pro": { input: 1.25, output: 5 }
};
function formatUsd(value) {
  const abs = Math.abs(value);
  const decimals = abs < 1e-4 ? 6 : abs < 0.01 ? 5 : 4;
  const formatted = value.toFixed(decimals);
  return `$${formatted}`;
}
function buildFigure(tokensJson, tokensToon, pricing, scale) {
  const jsonCost = tokensJson * scale / 1e6 * pricing.input;
  const toonCost = tokensToon * scale / 1e6 * pricing.input;
  const diff = toonCost - jsonCost;
  return {
    json: jsonCost,
    toon: toonCost,
    difference: diff,
    jsonFormatted: formatUsd(jsonCost),
    toonFormatted: formatUsd(toonCost),
    differenceFormatted: formatUsd(diff)
  };
}
function calculateCostFromTokens(jsonTokens, toonTokens, opts) {
  const pricing = opts.pricing ?? DEFAULT_PRICING[`${opts.provider}:${opts.model}`] ?? { input: 1, output: 1 };
  const perRequest = buildFigure(jsonTokens, toonTokens, pricing, 1);
  const per1K = buildFigure(jsonTokens, toonTokens, pricing, 1e3);
  const per100K = buildFigure(jsonTokens, toonTokens, pricing, 1e5);
  const per1M = buildFigure(jsonTokens, toonTokens, pricing, 1e6);
  const centsPerRequest = `${(perRequest.difference * 100).toFixed(4)}\xA2`;
  return {
    pricing,
    perRequest,
    per1K,
    per1M,
    per100K,
    normalized: {
      centsPerRequest,
      per100K: per100K.differenceFormatted
    }
  };
}

// toon-optimizer/core/analyzer.ts
function analyzeSavings(data, opts) {
  const tokenizer = opts?.tokenizer ?? new NaiveCharTokenizer();
  const model = opts?.model;
  const jsonString = JSON.stringify(data);
  const jsonTokens = tokenizer.countTokens(jsonString, model);
  const toonString = (0, import_toon3.encode)(data);
  const toonTokens = tokenizer.countTokens(toonString, model);
  const structure = analyzeStructure(data);
  const tokens = summarizeTokens(jsonTokens, toonTokens);
  const recommendation = buildRecommendation(structure, tokens);
  const costOptions = {
    provider: opts?.cost?.provider ?? "openai",
    model: opts?.cost?.model ?? model ?? "gpt-4o-mini"
  };
  if (opts?.cost?.pricing) {
    costOptions.pricing = opts.cost.pricing;
  }
  const cost = calculateCostFromTokens(jsonTokens, toonTokens, costOptions);
  const result = {
    tokens,
    cost,
    structure,
    recommendation
  };
  if (opts?.conciseSummary) {
    result.summary = formatConciseSummary(structure, tokens, result.cost, recommendation);
  }
  return result;
}
function summarizeTokens(jsonTokens, toonTokens) {
  const diff = toonTokens - jsonTokens;
  const diffPct = jsonTokens === 0 ? 0 : diff / jsonTokens * 100;
  return {
    jsonTokens,
    toonTokens,
    tokenDiff: diff,
    diffPct
  };
}
function buildRecommendation(structure, tokens) {
  const suggestions = [];
  let recommended = tokens.tokenDiff < 0 && structure.verdict === "tabular";
  let reason;
  if (structure.verdict !== "tabular") {
    recommended = false;
    if (structure.verdict === "deeply_nested") {
      const exceeded = structure.exceededBy ?? Math.max(0, structure.maxDepth - 3);
      reason = `Deep nesting detected (depth ${structure.maxDepth}, exceeded by ${exceeded}). TOON adds overhead.`;
      suggestions.push("Flatten nested arrays or split payloads before converting.");
      suggestions.push("Extract nested collections to top-level arrays and link by IDs.");
    } else if (structure.verdict === "non_tabular") {
      reason = "Data is not a tabular array of objects.";
      suggestions.push("TOON works best for arrays of objects with consistent keys.");
    } else {
      reason = "Row key consistency below threshold for TOON.";
      suggestions.push("Normalize object keys across rows before converting.");
    }
  } else if (tokens.tokenDiff >= 0) {
    recommended = false;
    const pct = tokens.diffPct.toFixed(1);
    reason = `TOON uses ${pct}% more tokens than JSON.`;
    suggestions.push("Keep JSON for this payload or flatten nested fields.");
  } else {
    const pct = Math.abs(tokens.diffPct).toFixed(1);
    reason = `TOON reduces tokens by ${pct}%.`;
    suggestions.push("Proceed with TOON conversion for lower token usage.");
  }
  const alternatives = buildAlternatives(structure);
  const rec = { recommended, reason, suggestions };
  if (alternatives) rec.alternatives = alternatives;
  return rec;
}
function formatConciseSummary(structure, tokens, cost, rec) {
  const dir = tokens.tokenDiff < 0 ? "saves" : "adds";
  const pct = Math.abs(tokens.diffPct).toFixed(1);
  const per1M = cost.per1M.differenceFormatted;
  const depthPart = structure.verdict === "deeply_nested" ? ` (depth ${structure.maxDepth} > ${structure.depthThreshold})` : "";
  const action = rec.recommended ? "convert to TOON" : "keep JSON";
  return `TOON ${dir} ${pct}% tokens (${per1M} per 1M)${depthPart}: ${action}.`;
}
function buildAlternatives(structure) {
  if (structure.verdict === "deeply_nested" || structure.verdict === "mixed") {
    const example = {
      insteadOf: "company.departments[].teams[].members[]",
      use: {
        companies: [{ id: "companyId", name: "Acme" }],
        departments: [{ id: "deptId", companyId: "companyId", name: "Engineering" }],
        teams: [{ id: "teamId", deptId: "deptId", name: "Platform" }],
        members: [{ id: "memberId", teamId: "teamId", name: "Alice" }]
      }
    };
    return {
      currentStructure: `Deeply nested (depth ${structure.maxDepth})`,
      suggestedStructure: "Flat arrays with references (IDs linking relations)",
      exampleRefactoring: example,
      potentialSavings: "40\u201350% possible if arrays become tabular"
    };
  }
  return void 0;
}

// toon-optimizer/core/optimizer.ts
var import_toon4 = require("@toon-format/toon");
function smartConvert(data, options) {
  const autoDetect = options?.autoDetect ?? true;
  const threshold = options?.threshold ?? 0.2;
  const fallback = options?.fallback ?? "json";
  const analysis = analyzeSavings(data);
  if (!autoDetect) {
    const toon2 = toTOONText(data, options);
    return { format: "toon-text", data: toon2, analysis };
  }
  const diffPct = analysis.tokens.diffPct;
  const baseRecommended = analysis.recommendation.recommended;
  const meetsThreshold = baseRecommended && diffPct <= -threshold * 100;
  if (meetsThreshold) {
    const toon2 = toTOONText(data, options);
    return { format: "toon-text", data: toon2, analysis };
  }
  if (fallback === "json") {
    return { format: "json", data, analysis };
  }
  const toon = toTOONText(data, options);
  return { format: "toon-text", data: toon, analysis };
}
function restore(payload) {
  if (payload.format === "json") return payload.data;
  return (0, import_toon4.decode)(payload.data);
}

// toon-optimizer/streaming/stream.ts
function streamTOON(source, opts) {
  let ReadableCtor;
  try {
    ReadableCtor = require("stream").Readable;
  } catch {
    throw new Error("streamTOON requires Node.js stream module at runtime.");
  }
  const iterator = getAsyncIterator(source);
  const perChunk = Math.max(1, opts?.perChunk ?? 32);
  const name = opts?.headerName ?? "rows";
  let columns = opts?.columns;
  let started = false;
  let count = 0;
  return new ReadableCtor({
    async read() {
      try {
        if (!started) {
          started = true;
          const first = await iterator.next();
          if (first.done) {
            this.push(`${name}[0]{}:
`);
            this.push(null);
            return;
          }
          if (!columns) columns = Object.keys(first.value);
          this.push(`${name}[?]{${columns.join(",")}}:
`);
          this.push(`  ${columns.map((c) => stringify(first.value[c])).join(",")}
`);
          count++;
        }
        for (let i = 0; i < perChunk; i++) {
          const next = await iterator.next();
          if (next.done) {
            this.push(null);
            return;
          }
          this.push(`  ${columns.map((c) => stringify(next.value[c])).join(",")}
`);
          count++;
        }
      } catch (err) {
        this.destroy(err);
      }
    }
  });
}
function stringify(v) {
  if (v === null || v === void 0) return "";
  if (typeof v === "string") return escapeCsv(v);
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  return escapeCsv(JSON.stringify(v));
}
function escapeCsv(s) {
  if (/[,\n"]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}
function getAsyncIterator(src) {
  if (src[Symbol.asyncIterator]) {
    return src[Symbol.asyncIterator]();
  }
  const it = src[Symbol.iterator]();
  return {
    next: async () => it.next(),
    return: async () => it.return ? it.return() : { done: true, value: void 0 },
    throw: async (e) => it.throw ? it.throw(e) : Promise.reject(e)
  };
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  AnthropicTokenizer,
  GoogleTokenizer,
  NaiveCharTokenizer,
  OpenAITokenizer,
  analyzeSavings,
  fromTOON,
  getDefaultTokenizer,
  restore,
  smartConvert,
  streamTOON,
  toTOON
});
//# sourceMappingURL=index.cjs.map