# ADR-002: Test Coverage Architecture — Task 2 Decisions

**Date:** 2025-05-23
**Status:** Accepted

---

## Decision 1: BasePage Abstract Class

Every POM extends `BasePage`. It holds the `page` reference, the shared
loader/toast locators, and utilities that every page needs: `goto()`,
`waitForPageLoad()`, `waitForToast()`.

**Why not a flat POM per page?**
Without a base, every page object duplicates the same waitForPageLoad logic.
One change (the loader selector changes) breaks every POM individually.
With a base, it's one fix.

**What the base does NOT do:** assertions. The base provides navigation and
wait primitives. Assertions stay in tests. This keeps the boundary clear.

---

## Decision 2: Component Objects for Shared UI

`NavBar` is a component object, not a base class. Pages that need navigation
compose it in: `this.nav = new NavBar(page)`.

**Why composition?**
If NavBar were a base class, every page that extends it inherits all nav
methods, even pages where nav isn't relevant (e.g., a modal). Composition
is explicit about what a page actually needs.

---

## Decision 3: Data-Driven Tests via JSON, Not Inline Arrays

Invalid credential sets and form validation cases live in `test-data/` JSON files,
not as inline arrays in the test file.

**Why?**
- A PM or manual tester can add a new case by editing JSON — no TypeScript required
- The test loop stays clean: `for (const case of data.invalidCases)`
- JSON files are diffable: a PR that adds a new edge case shows exactly what changed

**Trade-off:** JSON imports require `resolveJsonModule: true` in tsconfig. Minor.

---

## Decision 4: Schema Validation in API Tests

Every API test that creates or fetches an entity runs `validateSchema()` against it.

**Why?**
API contract drift is silent. A backend change that renames `createdAt` to
`created_at` doesn't throw — it just means the frontend field renders blank.
Schema validation on every response catches this at the API test level,
before it reaches a UI test or a user.

---

## Decision 5: `timed()` Wrapper for Response Time Assertions

Response time assertions use `await timed(() => apiClient.suites.get(id))`
rather than manual `Date.now()` calls.

**Why?**
- Consistent: one utility, same measurement everywhere
- Readable: `assertResponseTime(durationMs, 500, 'GET /suites/:id')` states the contract clearly
- The label in the assertion error message tells you exactly which call was slow

---

## Decision 6: Two Failure Signal Surfaces

Playwright HTML report: immediate, local, per-run. Engineers open it after a
failed test to see the screenshot and trace.

Allure: trend tracking. Pass rate over time, top-failing tests, flakiness history.
This is the "quality signal" view — what the team looks at in retro, not after
a single run.

Jenkins integration: `junit.xml` output that Jenkins' native test result
publisher parses. No extra plugin required. Historical trend charts built in.

