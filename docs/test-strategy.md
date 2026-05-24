# Test Strategy — TestMu QA Framework

**Author:** Amar | **Version:** 3 (Task 3 final) | **Status:** Active

---

## Coverage Rationale

### Why these three layers

**API tests first** — they're the fastest feedback signal. A regression in the suite
CRUD API shows up in 90 seconds without a browser. We run them on every PR.

**UI tests with API-first setup** — every UI test receives a fully-seeded state via
API before the browser opens. This eliminates setup flakiness (clicking through forms to
create test data) and decouples setup failures from assertion failures. When a UI test
fails, it failed on the thing it was testing, not on a side-effect of setup.

**E2E hybrid tests** — the "does the whole stack agree?" layer. API creates, UI verifies.
And reversed: UI creates, API verifies. These are the tests that catch the class of bug
where the backend and frontend have silently drifted apart.

### What was chosen and why

- **Login flows** — front door of the product; data-driven over JSON for invalid creds
- **Dashboard interactions** — most-used page; search, nav, stats are the daily touchpoints
- **Suite form validation** — forms are the most common regression surface; parameterised over JSON so non-engineers can add cases
- **API CRUD + schema validation** — every response validated against a schema; catches contract drift before it hits the frontend
- **Authentication error paths** — 401/400/invalid-token; security boundary tests
- **Cross-browser smoke** — chromium + firefox on login render; one extra project, catches CSS/JS compat regressions
- **Response time assertions** — `assertResponseTime(durationMs, 500)` on every API test; performance regressions are caught at the API layer

---

## Risk Analysis

### Risk 1: Test data isolation — HIGH

Shared project IDs (`proj-001`) used across tests assume staging state. If tests
accumulate data or another engineer's test modifies the project, assertions on list
endpoints become non-deterministic.

**Mitigation:** `global.setup.ts` creates a dedicated test run project; `global.teardown.ts` deletes it. The project ID is injected as an env var, not hardcoded.

---

### Risk 2: Debounced UI inputs — MEDIUM

The suite search input is debounced. Tests that fill the input and immediately assert
filtered results may run before the debounce fires. Current mitigation (`waitForPageLoad`)
waits for network idle, but a slow agent could still lose the race.

**Mitigation:** Replace `waitForPageLoad` after search with `waitForResponse('**/suites*')`
from `utils/ui/waitHelpers.ts` — waits for the actual network call, not an arbitrary condition.

---

### Risk 3: Auth token expiry on slow nightly runs — MEDIUM

`storageState` saved by `auth.setup.ts` contains a session with a finite TTL.
On a 45-minute nightly run with 4 parallel shards, later tests may hit an expired
token and fail with 401 errors that look like product bugs.

**Mitigation:** Global setup checks token validity and re-authenticates if needed.
Short-term: set session TTL to 24h on staging. Long-term: use API key auth in fixtures,
session auth only for browser tests that specifically test login UX.

---

### Risk 4: Nightly pipeline agent availability — LOW

The `qa-node` agent label assumes a persistent agent is always available. If the agent
is offline when the nightly cron fires, the build queues silently and nobody notices
until someone checks Jenkins in the morning.

**Mitigation:** Add a Jenkins job health monitor that alerts if no `testmu-qa/nightly`
build has completed in the last 26 hours. Or migrate to ephemeral agents (see README).

---

## Improvement Plan

### Sprint 1 (now)
- Wire global setup/teardown for isolated project IDs
- Replace debounce waits with `waitForResponse`
- Add `@flaky` tagging policy to team wiki

### Sprint 2
- Allure server running in Docker on the Jenkins agent
- Slack integration for `check-flaky.js` output
- WebKit (Safari) added to cross-browser project

### Sprint 3
- Test run history dashboard (Option B, now that data exists)
- `--last-failed` PR re-run stage
- Role-based access control tests (viewer can't delete, member can't admin)

### Sprint 4
- Test coverage for run execution and results view (the core product flows)
- Pagination tests on list endpoints
- Network failure / offline state tests via `page.route()`
