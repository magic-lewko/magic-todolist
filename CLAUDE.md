# magic-todolist

Domowy planer dla dwojga (albo jednej osoby): zadania, zakupy, obowiązki, kalendarz i status
„gdzie jestem”. PWA na telefon, dane w Arkuszu Google, wydarzenia w Kalendarzu Google. Mock:
`.msa/pages/2026-12-08-1104-magic-todolist-mock-pwa-solo.html`, plany i dowody: `.msa/pages/`.

Write here only what Claude cannot learn by reading the code.

## Commands

```bash
pnpm install          # once
pnpm dev              # Vite without the service worker: http://127.0.0.1:4300/magic-todolist/
pnpm start            # build + static server like GitHub Pages: http://127.0.0.1:4310/magic-todolist/
pnpm check            # svelte-check, eslint, prettier, Vitest, build - must pass before a commit
pnpm check:fast       # the same without the build (the Stop hook runs it)
pnpm test:e2e         # Playwright on the built app, video of every test in test-results/
pnpm icons            # only when public/icon.svg changes
bash deploy.sh        # build and publish to https://magic-lewko.github.io/magic-todolist/
pnpm script:build     # bundle apps-script/ into apps-script/dist/Code.js (no upload)
pnpm script:push      # build and clasp push only (the sheet menu runs it; phones keep the old version)
pnpm script:deploy    # build, clasp push, redeploy the web app under the same address
```

The sheet script lives in `apps-script/` (TypeScript, bundled by esbuild into one IIFE plus
top-level functions). `pnpm script:deploy` needs `pnpm exec clasp login` once on this computer
(the user's private Google account) and the Apps Script API turned on. Its first run creates the
"Dom" sheet; then the user runs "setup" once in the script editor to grant access, and the "Dom"
menu in the sheet gives each person their link.

## Decisions

- Svelte 5 + TypeScript + Vite, pnpm - the same stack as front-forge and magic-mini-fiszki.
- Backend (from T2): Google Apps Script web app bound to the sheet, one secret key per person, on
  the user's private Google account. Not Google APIs from the browser: no login popups in the
  installed iPhone app, and the script can run jobs in the background.
- Hosting: GitHub Pages, public repo, gh-pages branch, `deploy.sh` copied from magic-mini-fiszki.
  The origin `magic-lewko.github.io` is shared with the flashcards app: every cache, IndexedDB and
  storage name starts with `mtl`, and the service worker deletes only `mtl-` caches.
- Service worker protocol from magic-mini-fiszki: atomic install with `?v=`, start always from the
  cache of the running version, no `skipWaiting` until the user taps "Odśwież".
- The contract with the script is fixed in `src/lib/protocol.ts`: one POST with `text/plain`,
  the key in the body, ids made on the phone. Apps Script has no CORS preflight and answers 200
  even on errors, so only our JSON counts as an answer.
- Dates are text `YYYY-MM-DD`, times `HH:MM`, never `Date` in the data.
- The demo household (Ola and Kuba) lives under its own IndexedDB key and never sends anything.
- Other households get their own copy of the template sheet with the script (T7).
- Code, file names and comments in English; UI texts in Polish.
- Plans: T1 base, T2 sheet and script, T3 Dziś and Zadania, T4 Zakupy, T5 Obowiązki,
  T6 Kalendarz, status and solo mode, T7 look "Cisza" and dark mode, T8 budget (expenses typed by
  hand, no bank), T9 Trening and T10 Jedzonko moved from the portfolio repo (with shakes).
- Look "Cisza": every colour is a token in `src/styles.css` (light `:root`, dark
  `:root[data-theme="dark"]`); components never hard-code a colour. People keep the hues of their
  Google event colours on both phones (p1 Peacock, p2 Grape, both Banana).
- Budget (T8): money is whole grosze in the app and text like "45,90" in the "Wydatki" tab;
  limits are the Ustawienia row "budzet" ("Jedzenie 2000, Dom 500"), changed from the app as the
  settings row "budget".
- Trening (T9) and Jedzonko (T10) keep their data on the phone (localStorage `mtl-trening*`,
  `mtl-jedzonko*`), not in the sheet; moving from the old portfolio apps goes through their backup
  file. No photos and no QR code (they would weigh down every service worker update).
- Asystent (T18): Claude is a third assignee, `asst` in the app and "Asystent" in the column
  "kto". It works only when asked, through the user's skill dom-planner (outside this repo), and
  writes the columns "wynik" (one option per line, parts split by " · ", link last) and
  "wiadomosc". Its tasks have no time and no calendar event and are not on Dziś.
- Recipes and training programs from paid e-books never enter this public repo in readable form:
  recipes only as the encrypted `src/lib/food/data/recipes.bin`, whose key comes by the link
  `#/jedzonko?book=<key>` and never goes into backups or plan links; programs only from a file
  loaded on the phone. Do not name the e-books in code or tests.

## Gotchas

- The theme choice is `mtl-theme` in localStorage; an inline script in `index.html` sets
  `data-theme` before the first paint, so keep it in sync with `src/lib/theme.ts`.
- Scripts in `scripts/` are TypeScript run directly by Node 24 (type stripping): only erasable
  syntax, imports with the `.ts` extension.
- `dist/sw.js` is made by `scripts/build.ts`; `public/sw.js` must not exist.
- The update test rewrites `dist/sw.js` and restores it at the end; do not run it against a dist
  you are about to deploy without rebuilding (deploy.sh always rebuilds).
- Playwright routes do not see requests the service worker answers from its cache. The tests
  rely on that to prove the start from the cache.
- Playwright does not route the request that follows a fulfilled 302: the browser sends it to the
  real host. So `e2e/fake-script.ts` answers the script POST with 200 at once and blocks every
  request that leaves 127.0.0.1. The real Google redirect is checked only against the live script.
- `.clasp.json` (script id) and `apps-script/deployment.local.json` (web app id) are local and
  ignored. The web app id is baked into the bundle, so the links of the "Dom" menu point at it.
  Never commit them, print them on proof pages, or put a person's key anywhere.
- A new Google scope (T6 added Calendar) needs this order: `pnpm script:push`, the user runs Dom ->
  "Przygotuj arkusz" and accepts, only then `pnpm script:deploy` and `bash deploy.sh`. A new
  deployment before the consent breaks every phone until someone accepts.
- Calendar "Dom" (one shared calendar, made by "Przygotuj arkusz", its id in the script property
  `calendar_id`): the person of an event is the tag `mtl_who`, else its colour (7 p1, 3 p2, 5
  both), else its creator (the owner is p1). A task with a time has its own event (`mtl_task` tag,
  id in the "wydarzenie" column); the script moves or deletes it after every change of the task.
  Events it could not delete wait in Ustawienia `wydarzenia_do_usuniecia`; new events wait on the
  phone ("later") while the calendar is down.
- A tab or column added by a new script version (T8 "Wydatki", T18 "wynik" and "wiadomosc") is
  made by the web app itself on the first request after `HEADERS` changes (`ensureTabs` in
  `apps-script/setup.ts`, remembered in the script property `tabs_schema`); only a new Google
  scope needs "Przygotuj arkusz".
- The "Historia" tab is part of the logic: the script reads its last 5000 rows to skip changes
  sent twice ("zmiana") and to refuse a change older than the last change of a field ("czas",
  "pola"). Nobody clears it by hand.

## Delivery

- Base branch: main. Task branch: `feat/t<n>-<short-name>` (or `fix/...`).
- Git in English: commit subject, PR title and any git text. One line, Conventional Commits, with
  the task key, for example `feat: T2 sheet script and phone sync`. No body, no AI attribution.
  This overrides the Polish-commit rule of the parent MagicAssistSandbox folder.
- PR: title only, empty description. Deploy with `bash deploy.sh` after the merge.
- No ticket system: plans and proof pages are in `.msa/pages/` with the task key in the file name.
- Checks before a commit: `pnpm check` and `pnpm test:e2e`.
