# TFVM Rangliste — build plan

Static site that mirrors the old Kickerstudio TFVM DYP ranking (kickerstudio.de), fed by the
Kickertool V3 (tournament.app) API. All decisions below are settled with the user; implement
as specified. Do not reopen decided questions.

Reference repos (patterns to follow, not to copy blindly):

- https://github.com/pubrrr/flex-dyp-rankings — update-job + static-site architecture (closest match)
- https://github.com/kc-muenchen/kcm-ranking — UI inspiration (player detail, season selector, theme toggle)

## Steps

### 1. Protect the token

`token` file in repo root holds a valid Kickertool V3 private API token. It must never be
committed.

- Write `.gitignore` containing `token`, `node_modules`, `dist`, `.playwright-mcp/` BEFORE any
  other file exists in git.
- Update job reads the token from `process.env.API_TOKEN` (GitHub Actions secret; set later
  by user).

Done when: `git status` ignores `token`, job code has no literal token.

### 2. Scaffold

- Vite + React + TypeScript + Tailwind, ESLint + Prettier (mirror flex-dyp's configs).
- Layout: `src/` (site), `updateJob/` (Node script, no build step — plain `.ts` run with
  Node's TypeScript support, as flex-dyp does), `public/` (committed JSON output),
  `.github/workflows/`.

Done when: `npm run dev` shows empty app page, `npm run build` succeeds.

### 3. Update job

Node script `updateJob/main.ts`:

1. `GET /tournaments` → filter:
    - `state === 'finished'`
    - date is a Monday (local Europe/Berlin — see date quirk below)
    - date within `[season.startDate, season.finalDate)` — season config in
      `updateJob/seasons.ts` (see reference below)
2. For each matching tournament: fetch detail, final standings, qualification standings,
   all group matches (endpoints below).
3. Write `public/{season}.json`, commit via GitHub Actions (flex-dyp's
   `update-cronjob.yml` pattern). Cron: daily.
4. Only write/commit when data changed.

Done when: running locally against the real token produces a correct `public/2027.json`-shaped
file from any finished test tournament, and a dry run changes nothing on no new data.

### 4. Ranking computation + tests

`src/ranking/` pure functions with vitest:

- points per placement (table below), incl. the 33-vs-30 edge case (round-of-16 detection
  from stored elimination-stage matches)
- season aggregation: per player Punkte, Teilnahmen, ⌀ (Punkte/Teilnahmen)
- sort: Punkte desc → ⌀ desc → Teilnahmen asc → name asc
- top-20 qualification flag

Tests must cover: every points row, round-of-16 played vs not played, tie-breaks, empty
season, Monday/season-window filtering.

Done when: all tests green and each rule above has a test.

### 5. UI

"TFVM Rangliste", German throughout, dark/light theme toggle.

- Header: title, "Stand: {last updated}" from JSON.
- Main: sortable table — Platz, Spieler, Punkte, # (Teilnahmen), ⌀; top-20 marker (badge or
  border) on qualifying rows; search/filter field.
- Player click → modal: per-tournament history (date, Platz, Punkte) + totals.
- Season selector (reads all `public/*.json`).
- Footer: link to http://kickerstudio.de/base/de/rangliste/tfvm-dyp/07122026/a2700/c6415
  (old seasons) and https://live.kickertool.de/tfvm (live results).
- No per-tournament columns in the main table (that was the Kickerstudio layout's flaw —
  50-column horizontal scroll). Per-tournament data lives in the player modal only.

Done when: mobile and desktop usable, all listed elements present.

### 6. Deploy

GitHub Pages via Actions (flex-dyp's `deploy.yml` pattern): build on push to main, deploy.
User adds `API_TOKEN` secret and enables Pages — leave TODO comments in the workflows for
both.

Done when: site reachable on GitHub Pages URL.

## Reference

### Kickertool V3 API (verified by live spike, 2026-12-13)

Base URL `https://api.tournament.io/v1/public`, header `Authorization: Bearer <token>`.
Docs at https://docs.api.tournament.io/ are stubs for most endpoints — the routes below are
verified working; do not trust doc-page URLs over these.

- `GET /tournaments?limit=100` — list. Fields: `id`, `name`, `date` (ISO, UTC — quirk
  below), `state` (`running`/`finished`), `numPlayers`, `disciplines[]` with `entryType`
  (`monster_dyp`) and `modes` (`monster_dyp`, `elimination`).
- `GET /tournaments/:id` — disciplines → `stages[]` → `groups[]`. Stage 1:
  group `COMMON-QUALIFICATION`, `tournamentMode: "monster_dyp"`. Stage 2: KO groups,
  `tournamentMode: "elimination"` (one group per bracket, e.g. name "Profi").
- `GET /tournaments/:id/groups/:groupId/standings` — on the **KO group**: **final
  tournament ranking, explicit `rank` 1..N for every player** (this is the placement the
  points formula uses). On the qualification group: stats (no `rank` field — array order is
  the ranking): `entry{id,name}`, `matches`, `goalsDiff`, `setsDiff`, `averageBh1`,
  `correctedPointsPerMatch`.
- `GET /tournaments/:id/groups/:groupId/matches` — match list: `entries` (team with nested
  players), `encounters` (sets/scores), `displayScore`, `state`, `roundName`
  (`FINALS-1-1` final, `FINALS-1-2`, `FINALS-1-4`, `THIRD_PLACE`; the trailing number = match
  count in that round), bye matches included, `stageId`, `groupId`.
- `GET /tournaments/:id/entries` — entries with stable local-DB IDs (e.g. `00-2547`).
- `GET /tournaments/:id/group/:groupId/entries` — qualification group: individual players. KO group: teams with nested player entries
  (`entries[]`), used to explode team standings into individual players.

Quirks found in the spike:

- **KO standings rank teams**: the elimination group standings list teams ("A / B"), not players.
  The update job explodes each team standing into its players (resolved via the group entries
  endpoint), giving every player the team's rank.
- **KO standings don't cover everyone**: with an odd player count, players eliminated before the KO
  stage are missing from the KO standings (e.g. 9 qualification players, 8 in the KO). The update
  job appends them with the next free rank, ordered by their position in the qualification
  standings (closest available approximation of their relative placement).

- **Date quirk**: `date` is stored as UTC but represents local midnight, e.g.
  `2026-12-06T23:00:00.000Z` = Monday 07.12.2026 00:00 CET. Monday check must shift for
  timezone (flex-dyp shifts +3h; do it explicitly with a named offset, not magic).
- Standings of the qualification group carry no `rank`; use array index + 1 if ever needed.
- Unscoped routes (`/groups/:id/standings`) return 404 — tournament-scoped path required.
- Rate limit 120 req/min per endpoint — irrelevant at 1 tournament/week, but batch politely.
- `PUT /matches/:id/result` exists with the same token — treat the token as write-capable,
  never expose it to the client.

Test tournament for development: id `tio:sNzcjrAc1FJwU` ("test 1", monster_dyp +
elimination, 5 players). It may be deleted by the user at any time — job must handle
`404 TOURNAMENT_NOT_FOUND` and empty tournament lists gracefully.

### Season config (`updateJob/seasons.ts`)

```ts
export const seasons = [{ name: '2027', startDate: '2027-01-11', finalDate: '2027-12-13' }]
```

A tournament counts iff: finished + Monday (Berlin) + `startDate <= date < finalDate`.
The final (13.12.2027, top-20 players) is excluded by the `<` bound. User updates this file
once per season via PR.

### Points formula (Kickerstudio TFVM DYP — the system this site mirrors)

| Final rank | Points                                                                            |
| ---------- | --------------------------------------------------------------------------------- |
| 1          | 50                                                                                |
| 2          | 46                                                                                |
| 3          | 43                                                                                |
| 4          | 39                                                                                |
| 5–8        | 36                                                                                |
| 9–12       | 33 — **only if** a round of 16 (Achtelfinale) was played in the KO stage, else 30 |
| 13+        | 30                                                                                |

Round-of-16 detection: from the tournament's elimination-stage matches — a KO round whose
first round contains 16 distinct entries (8 matches, `FINALS-1-8`-style round). Source:
http://kickerstudio.de/base/de/rangliste/tfvm-dyp/07122026/a2700/c6415 "Informationen zur
Rangliste" block (formula above is quoted from there).

### Data model — `public/{season}.json`

```jsonc
{
    "updated": "13.12.2026, 20:15",
    "tournaments": [
        {
            "id": "tio:...",
            "name": "...",
            "date": "2027-01-11",
            "standings": [{ "entryId": "00-2547", "name": "...", "rank": 1 }],
            "matches": [/* raw group matches, kept for the future Elo feature */],
        },
    ],
}
```

Keep raw matches even though v1 ranking only needs standings — future Elo reads them without
re-fetching history.

### Out of scope (decided, do not build)

- Elo — later milestone; only the data storage (matches) prepares for it.
- Backend/database — not needed; JSON in repo scales for 1 tournament/week.
- Alias map for player names — local player DB IDs are stable; add only if duplicates appear.
- Kickerstudio historical data — 2026 and earlier stay on kickerstudio, ranking starts
  fresh 11.01.2027.
