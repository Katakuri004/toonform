# API Reference (v1)

## Core
- `toTOON(data, opts?) => string` (textual TOON)
- `fromTOON(toonText) => any`
- `analyzeSavings(data, { tokenizer, model }?) => Savings`
- `smartConvert(data, { autoDetect, threshold, fallback, schema, validate }?)`
- `streamTOON(iterable, opts?) => Readable (text lines)`

## Cost
- `calculateCost(data, { provider, model, pricing?, tokenizer? })`

## Tokenizers
- `NaiveCharTokenizer`, `OpenAITokenizer`, `AnthropicTokenizer`, `GoogleTokenizer`
- `getDefaultTokenizer(provider)`

## Integrations
- Express: `toonMiddleware({ autoConvert, paths, ...smartConvertOptions })`
- LangChain: `new TOONFormatter(options)`
- Vercel AI: `prepareVercelAIInput(data, options)`


