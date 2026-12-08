---
paths:
  - "src/**"
  - "scripts/**"
  - "e2e/**"
---

# Code rules

- Logic without DOM goes to `src/lib/*.ts` (pure functions, tested with Vitest next to the file).
  Svelte components and `*.svelte.ts` are the view and the app state only.
- Data shapes live in `src/lib/types.ts`. Dates are `IsoDate` text and times `ClockTime` text;
  never put a `Date` into data that is saved or sent.
- Everything the app keeps on the phone is named with the `mtl` prefix (IndexedDB `mtl`, caches
  `mtl-<version>`), because the origin is shared with other apps.
- Talk to the sheet script only through `src/lib/protocol.ts`. Do not add headers or a JSON
  content type to its requests.
- Do not add runtime dependencies without a good reason; the built app ships only the Svelte runtime.
- UI texts in Polish, plain hyphen only. Code, names and comments in English.
- eslint limits: 220 lines per file, complexity 10, no inline comments.
