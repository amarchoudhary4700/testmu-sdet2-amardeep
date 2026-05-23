# TestMu QA Framework

> Hybrid Playwright + TypeScript test framework for the TestMu AI platform.
> UI and API tests live together. API handles setup. UI handles assertion. Reports tell a story.

---

## Philosophy

**The problem this solves:**
- UI and API tests were in separate repos with no shared utilities
- Flaky tests caused by brittle selectors and no stable state setup
- Reports nobody trusted because failures were noise, not signal

**The approach:**
- Single repo, single framework, shared contracts
- API-first setup: test data created via REST, never via UI clicks
- UI for what only UI can verify: rendering, flows, user-facing state
- Every test is independently runnable and leaves no side-effects

---

## Architecture

```
testmu-qa-framework/
├── tests/
│   ├── ui/          # Browser-based validation tests
│   ├── api/         # API contract + integration tests
│   └── e2e/         # Hybrid flows: API setup → UI verify
├── pages/           # Page Object Models (POM)
├── fixtures/        # Playwright fixtures: auth, API client, test user
├── utils/
│   ├── api/         # API client wrappers (typed, reusable)
│   ├── ui/          # UI helpers: waits, selectors, assertions
│   └── common/      # Shared: logger, retry, date helpers
├── config/          # playwright.config.ts, env configs
├── test-data/       # Static seeds, user personas, project templates
├── types/           # Shared TypeScript interfaces and enums
└── reports/         # Output dir for HTML + JSON reports (gitignored)
```

---

## Stack

| Layer | Tool | Why |
|---    |---   |  ---|
| Browser automation | Playwright | Built-in network intercept, auto-wait, trace viewer |
| Language | TypeScript | Type-safe page objects and API contracts |
| API client | Playwright `request` context | Same auth session, no extra deps |
| Reporting | Playwright HTML + Allure | HTML for devs, Allure for trend tracking |
| CI | Jenkins | Matrix runs, artifact upload, Email on fail |

---

## Test Tagging Strategy

Every test is tagged at the spec level:

```ts
test('user can create a test suite', { tag: ['@smoke', '@e2e'] }, async ({ ... }) => {
```

| Tag | When to run |
|---  |          ---|
| `@smoke` | Every PR, < 2 min |
| `@regression` | Nightly, full suite |
| `@api` | API-only, no browser |
| `@e2e` | Hybrid flows, staging only |
| `@flaky` | Quarantined, tracked separately |

---

## Running Tests

```bash
# Install
npm install
npx playwright install --with-deps

# Smoke suite (fast, every PR)
npx playwright test --grep @smoke

# Full regression
npx playwright test

# API tests only (no browser)
npx playwright test tests/api/ --project=api

# Debug a single test with trace
npx playwright test tests/ui/login.spec.ts --headed --debug
```

---

## Environment Setup

Copy `.env.example` → `.env.local` and fill in:

```
BASE_URL=https://staging.testmu.ai
API_BASE_URL=https://api.staging.testmu.ai
ADMIN_EMAIL=
ADMIN_PASSWORD=
API_KEY=
```

---

## Flaky Test Policy

1. A test that fails 2+ times non-deterministically gets tagged `@flaky`
2. It moves to `tests/quarantine/` — still runs, but doesn't block CI
3. Owner gets assigned in the issue tracker with a 1-sprint SLA to fix
4. Fixed tests get re-promoted with a passing run count of ≥ 10

> A flaky test is a liability. We track it, we don't ignore it.

---

## CI Pipeline

See `Jenkinsfile`

- **On PR:** smoke suite, API tests, lint
- **Nightly:** full regression on staging
- **On failure:** trace artifact archived, email alert fired

---

## Contributing

- One page object per page/component
- No `page.waitForTimeout()` — use `expect(locator).toBeVisible()`
- API calls for all test data setup — never click through UI to create state
- Tag every test before merging

