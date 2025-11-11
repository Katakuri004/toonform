# Security Considerations

- Input limits: Configure `limits` in `toTOON`/`smartConvert` to cap size, depth, keys, and strings.
- Decoder hardening: Uses null-prototype objects; bounds-checks key indices; validates markers.
- Streaming: Enforce `itemCap`, `perChunkLimit`, and `abortSignal` for safe consumption.
- Validation: Optionally validate inputs with zod (peer) before conversion.
- Prototype pollution: No reliance on inherited properties; objects built via `Object.create(null)`.
- Error handling: Use try/catch at integration boundaries; avoid leaking internals in messages.


