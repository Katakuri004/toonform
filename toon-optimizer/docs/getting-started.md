# Getting Started

Install (local workspace placeholder):

```bash
npm install toon-optimizer
```

Basic usage (textual TOON):

```ts
import { toTOON, analyzeSavings, smartConvert, calculateCost } from 'toon-optimizer';

const toonText = toTOON(data); // TOON text
// Example:
// users[2]{id,name}:
//   1,Alice
//   2,Bob
const analysis = analyzeSavings(data);
const result = smartConvert(data, { autoDetect: true, threshold: 0.2, fallback: 'json' });
const cost = calculateCost(data, { provider: 'openai', model: 'gpt-4o-mini' });
```


