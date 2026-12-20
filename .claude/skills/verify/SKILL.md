---
name: verify
description: How to run this project, log in and prove that a change really works. Claude Code runs it before each commit. Use it also when the user says "sprawdź", "uruchom", "pokaż, że działa".
---

# Verify

This is the recipe to prove that a change works in the real app.

## Run the app

- `pnpm install` once.
- `pnpm start` builds the app and serves `dist/` like GitHub Pages at
  `http://127.0.0.1:4310/magic-todolist/`. Use this for anything about the service worker or offline.
- `pnpm dev` is the Vite dev server at `http://127.0.0.1:4300/magic-todolist/`, without the service
  worker.
- Check on a phone-sized viewport (412 px wide, the Playwright config uses Pixel 7).

## Log in

Without a link the app runs the demo household. A person connects by pasting their link from the
"Dom" menu of the sheet in Ustawienia ("Więcej" in the tab bar at the bottom, then "Ustawienia").
Never write a key or the web app id into the repo, a test or a proof page. Tests connect to the
fake script from `e2e/fake-script.ts` with its test keys (`KEY_P1` is "Mateusz", `KEY_P2` is
"Ania").

## Test data

The demo household is made by `src/lib/demo-data.ts` relative to today, so it is always the same
shape: 3 tasks due today or late, 12 open tasks (3 of them for the Asystent, 2 with a result),
7 things to buy, 5 events today.
To reset it, delete the IndexedDB database `mtl` in the browser.

## Checks

- `pnpm check` - svelte-check, eslint, prettier, Vitest, build. Must pass.
- `pnpm test:e2e` - Playwright on the built app (builds and serves by itself on port 4310).

## Proof

- `pnpm test:e2e` records a video of every test (`use.video: "on"` in `playwright.config.ts`).
  Videos: `test-results/<test name>/video.webm`.
- Each test saves a screenshot at the moment it proves its criterion with `proof(page, name)` from
  `e2e/helpers.ts` into `test-results/proof/`. Open the screenshot before calling a clip proof.
- Name tests after the plan's criteria (`AC1 ...`), one test per criterion.
- The tests keep service workers on, because the service worker is what they prove. Tests never
  talk to the real sheet: `FakeScript.install(context)` runs the real script logic on a sheet in
  memory and blocks every request that leaves 127.0.0.1. Never use `page.request` for writes.
- The only live check of the real script is a request without a key from the deployed app in a
  browser: it must get `{"v":1,"ok":false,"error":"bad-key"}`.
