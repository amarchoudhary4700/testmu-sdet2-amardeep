# ADR-001: Hybrid API + UI Test Strategy

**Date:** 2025-05-23
**Status:** Accepted
**Author:** Amar (QA Engineer, TestMu AI)

---

## Context

The existing regression suite had:
- UI tests creating test data by clicking through the app (slow, brittle)
- API tests in a separate repo with no shared auth or helpers
- No agreed tagging or run strategy — everything ran together or nothing did
- Flaky tests silently merged into the suite with no tracking

This ADR documents the foundational design decisions for the new unified framework.

---

## Decision 1: Single Repo, Shared Framework

**What:** UI and API tests live in one Playwright TypeScript project.

**Why:**
- Shared fixtures (auth session, API client, test user) eliminate duplication
- One `package.json`, one CI config, one place to look
- API tests run in a headless `request` context — no browser spun up, very fast

**Trade-off:** The repo grows larger. Mitigated by clear folder separation and project-level
Playwright configs that let you run only API or only UI tests independently.

---

## Decision 2: API-First Test Data Setup

**What:** All test data (users, projects, test suites, runs) is created via REST API in
`beforeAll` / fixture setup. UI tests receive a fully-seeded state.

**Why:**
- UI-based setup (clicking through forms) is 10–30x slower and couples test logic to UI flows
- API setup is deterministic — same payload, same state, every time
- Failures in setup are clearly separable from failures in the actual test assertion

**What UI is still used for:**
- The actual user-facing validation: rendering, navigation, form behaviour, error messages
- Anything that only manifests in a real browser (layout, JS-driven state, toast notifications)

---

## Decision 3: Page Object Model with Composition over Inheritance

**What:** Each page or major component gets its own class under `pages/`. No base class
inheritance chains. Shared behaviours (e.g., nav, modals) are composed in as helpers.

**Why:**
- Deep inheritance makes refactoring painful — one base change breaks many tests
- Composition is explicit: `this.navBar.goTo('projects')` is more readable than `super.navigate()`

**Structure:**
```
pages/
  LoginPage.ts
  DashboardPage.ts
  TestSuitePage.ts
  components/
    NavBar.ts
    Modal.ts
    Toast.ts
```

---

## Decision 4: Playwright Fixtures for Shared State

**What:** Auth state, API clients, and seeded test users are provided via custom Playwright
fixtures in `fixtures/`.

**Why:**
- Fixtures handle setup/teardown automatically — tests never leak state
- Auth is done once per worker (via `storageState`) — login doesn't run before every test
- Clean separation: test files describe behaviour, fixtures provide context

**Key fixtures:**
```ts
// fixtures/index.ts
export const test = base.extend<{
  apiClient: ApiClient;
  authedPage: Page;
  testUser: UserRecord;
}>({ ... });
```

---

## Decision 5: Flaky Test Quarantine, Not Deletion

**What:** Tests that fail non-deterministically are tagged `@flaky` and moved to
`tests/quarantine/`. They still run but don't block CI.

**Why:**
- Deleting flaky tests removes signal — you lose coverage silently
- Ignoring them poisons the suite — nobody trusts the report
- Quarantine = tracked, assigned, time-boxed. A flaky test has an owner and an SLA.

---

## Decision 6: Two Report Surfaces

**What:** Playwright's built-in HTML report for immediate test-run feedback. Allure for
trend dashboards and flakiness tracking over time.

**Why:**
- HTML report: fast, local, great for debugging a failing run
- Allure: tracks pass rate trends, top-failing tests, flaky test history — the "quality signal"
  surface the ticket asked for

---

## Consequences

- Engineers must tag every test before merging (enforced by CI lint step)
- No `page.waitForTimeout()` allowed — hard-fail in CI lint
- All test data setup must go through API utils — not UI clicks
- Flaky tests reviewed in every sprint retro

