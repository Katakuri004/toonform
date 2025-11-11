# Performance Guide

- Targets: <10ms per 1MB JSON on Node 18/20; streaming O(1) extra memory per chunk.
- Use streaming for arrays >10MB; set `perChunkLimit` and `itemCap` to control latency.
- Tune tokenizer: Provide an accurate tokenizer adapter to improve savings estimation.
- Avoid giant strings: Set `maxStringLength` to constrain worst-case behavior.
- Benchmarks: Run `node toon-optimizer/bench/index.js` (or ts-node) to compare JSON vs TOON.


