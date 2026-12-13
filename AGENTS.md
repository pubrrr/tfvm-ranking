# AGENTS.md

Static TFVM DYP ranking site: Kickertool V3 API → update job → committed JSON (`public/{season}.json`) → React site. Full build plan, API reference (verified endpoints, quirks), and settled product decisions live in `PLAN.md` — treat those decisions as fixed, do not reopen them.

## Layout

- `src/` — React site, German throughout. Ranking rules and their tests: `src/ranking/`.
- `updateJob/` — Node script, no build step. Runs with Node's native TypeScript support (Node ≥ 23), so keep `.ts` import extensions and erasable-only syntax.
- `public/*.json` — generated output. Never hand-edit; the job writes a season file only when its tournament data changed.

## Gotchas

- The `token` file at the repo root holds a write-capable Kickertool API token. Never commit, never log, never send it anywhere but the API. Local run: `API_TOKEN=$(cat token) npm run update`.
- Kickertool stores tournament `date` as UTC although it means Berlin local midnight. Always go through `updateJob/dateFilter.ts`; never parse the raw value.
- Season windows live in `updateJob/seasons.ts` — one PR per season. A tournament counts iff: finished + Monday (Berlin) + date within `[startDate, finalDate)`.
- Site reads seasons via `import.meta.glob('../public/*.json')` in `src/data.ts` — a season appears only after its JSON is committed and deployed.

## Checks

CI (`.github/workflows/test.yml`) runs: `check-format`, `check-types`, `check-lint`, `npm test`, `npm run build`. Run them before committing; `npx prettier --write .` fixes formatting.
