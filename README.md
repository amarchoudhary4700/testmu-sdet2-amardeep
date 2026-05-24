# TestMu QA Framework

> Hybrid Playwright + TypeScript test framework for the TestMu AI platform.
> UI and API tests live together. API handles setup. UI handles assertion. Reports tell a story.

---

## Table of Contents

- [Philosophy](#philosophy)
- [Architecture](#architecture)
- [Stack](#stack)
- [Task 1 — Scaffold and Planning](#task-1--scaffold-and-planning)
- [Task 2 — Framework and Test Coverage](#task-2--framework-and-test-coverage)
- [Task 3 — CI/CD Pipeline](#task-3--cicd-pipeline)
- [Running Tests](#running-tests)
- [Environment Setup](#environment-setup)
- [Selector Strategy](#selector-strategy)
- [Flaky Test Policy](#flaky-test-policy)
- [Reporting](#reporting)
- [Contributing](#contributing)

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
├── Jenkinsfile                    ← Main pipeline — 3 trigger modes
├── playwright.config.ts           ← 5 projects: api, ui, e2e, chromium-smoke, firefox-smoke
├── package.json
├── tsconfig.json
│
├── tests/
│   ├── ui/                        # Browser-based validation tests
│   │   ├── login.spec.ts          (login flows, cross-browser, data-driven)
│   │   ├── dashboard.spec.ts      (dashboard interactions, nav, search)
│   │   └── suite-form.spec.ts     (form validation, data-driven)
│   ├── api/                       # API contract + integration tests
│   │   ├── suites.spec.ts         (CRUD, error handling, schema, response time)
│   │   └── auth.spec.ts           (login, 401, 400, token validation)
│   ├── e2e/                       # Hybrid: API setup → UI verify
│   │   └── suite-api-ui-sync.spec.ts
│   └── quarantine/                # Flaky tests — tracked, not deleted
│
├── pages/                         # Page Object Models
│   ├── BasePage.ts                ← all POMs extend this
│   ├── LoginPage.ts
│   ├── DashboardPage.ts
│   ├── SuitePage.ts
│   └── components/
│       └── NavBar.ts              ← composed, not inherited
│
├── fixtures/
│   ├── index.ts                   ← extended test() with apiClient, testUser, pages
│   └── auth.setup.ts             ← runs once, saves storageState
│
├── utils/
│   ├── api/
│   │   ├── ApiClient.ts           (typed REST wrapper, namespaced by resource)
│   │   └── schemaValidator.ts     (lightweight runtime schema checks)
│   ├── ui/
│   │   └── waitHelpers.ts         (fillAndWaitForRequest, waitForTableRows, etc.)
│   └── common/
│       ├── logger.ts              (structured test-run logging)
│       └── customAssertions.ts    (assertResponseTime, timed, assertStatus)
│
├── config/
│   └── envConfig.ts               ← local | staging | production switching
│
├── test-data/
│   ├── users/login.json           (valid users, invalid creds, validation cases)
│   ├── suites/suite-form.json     (valid + invalid suite inputs)
│   └── seeds/projects.json        (static project seeds)
│
├── types/
│   ├── user.types.ts
│   └── suite.types.ts
│
├── docs/
│   ├── test-strategy.md
│   ├── hybrid-strategy.md
│   ├── coverage-architecture.md
│   └── ai-usage-log.md
│
└── reports/
    └── sample-report.html         ← sample passing + failing run with trace artifacts
```

---

## Stack

| Layer | Tool | Why |
|---|---|---|
| Browser automation | Playwright | Auto-wait, trace viewer, network intercept |
| Language | TypeScript | Type-safe POMs, contracts, and API responses |
| API client | Playwright `request` context | Shared auth session, zero extra deps |
| Design pattern | Page Object Model + Base Page | Encapsulation, one selector per locator |
| Data strategy | Externalised JSON + parameterised loops | Non-engineers can extend test data |
| Schema validation | Custom `validateSchema` utility | Catches API contract drift silently |
| Reporting | Playwright HTML + Allure + JUnit | Per-run debug + trend tracking |
| CI | Jenkins (Jenkinsfile) | PR smoke + nightly regression, email on fail |

---

## Task 1 — Scaffold and Planning

**Goal:** Clean folder structure, evidence of planning before a single test is written.

### What was built

The first commit shows planning artifacts, not just code:

- `README.md` skeleton documenting the problem, approach, and stack decisions before implementation
- `docs/hybrid-strategy.md` — six architecture decisions with context, rationale, and trade-offs acknowledged
- Full folder scaffold with separation of concerns: `pages/`, `tests/`, `utils/`, `fixtures/`, `config/`, `test-data/`, `types/`
- `playwright.config.ts` — multi-project config separating `api`, `ui`, `e2e` as independent run targets from day one
- `fixtures/auth.setup.ts` — login runs once, saves `storageState`; never repeats per test
- `fixtures/index.ts` — extended `test()` with `apiClient`, `testUser` (auto-creates, auto-cleans via API)

### Test Tagging Strategy

Every test is tagged at the spec level:

```ts
test('user can create a test suite', { tag: ['@smoke', '@e2e'] }, async ({ ... }) => {
```

| Tag | When to run |
|---|---|
| `@smoke` | Every PR, < 2 min |
| `@regression` | Nightly, full suite |
| `@api` | API-only, no browser |
| `@e2e` | Hybrid flows, staging only |
| `@flaky` | Quarantined, tracked separately |
| `@cross-browser` | Runs on chromium + firefox |

---

## Task 2 — Framework and Test Coverage

**Goal:** A framework another engineer can pick up tomorrow and extend without asking questions.

### Design Patterns

**BasePage** — all POMs extend `BasePage`. It holds the `page` reference and shared utilities (`goto()`, `waitForPageLoad()`, `waitForToast()`). No assertions in the base — only navigation and wait primitives.

**Component objects** — `NavBar` is composed into pages that need it, not inherited. Composition is explicit about what a page actually needs.

**Data-driven tests** — invalid credential sets and form validation cases live in `test-data/` JSON files. A PM can add a new edge case by editing JSON, not TypeScript.

**API-first setup** — all test data (users, suites) is created via REST API in fixtures. UI tests receive fully-seeded state. Failures in setup are clearly separable from failures in assertions.

### Test Coverage

| Area | Tests | Tags |
|---|---|---|
| Login — valid flow | 3 | `@smoke @ui` |
| Login — invalid credentials | 3 (data-driven) | `@regression @ui` |
| Login — form validation | 3 (data-driven) | `@regression @ui` |
| Login — UI behaviour | 2 | `@regression @ui` |
| Login — cross-browser | 1 (chromium + firefox) | `@cross-browser @smoke` |
| Dashboard — layout, nav, search | 4 | `@smoke @regression @ui` |
| Suite form — create, validate, delete | 5 (data-driven) | `@smoke @regression @ui` |
| API CRUD — suites | 5 | `@api @smoke @regression` |
| API error handling | 5 | `@api @regression` |
| API response time | 2 | `@api @regression` |
| API auth — login, 401, 400 | 5 | `@api @smoke @regression` |
| E2E — API↔UI state sync | 4 | `@e2e @smoke @regression` |

**Total: ~42 tests across 3 layers and 5 projects**

### Key Utilities

- `utils/api/ApiClient.ts` — typed REST wrapper, namespaced by resource (`apiClient.users`, `apiClient.suites`), throws readable errors with response body included
- `utils/api/schemaValidator.ts` — validates required fields, types, enums, and patterns on every API response
- `utils/common/customAssertions.ts` — `assertResponseTime()`, `timed()`, `assertStatus()` — consistent assertion helpers across all API tests
- `utils/common/retry.ts` — `retry()` with exponential backoff for transient network ops, `retryAssertion()` for eventually-consistent UI state
- `utils/ui/waitHelpers.ts` — `fillAndWaitForRequest()`, `waitForTableRows()`, `waitForStableText()` — the anti-`waitForTimeout()` toolkit

---

## Task 3 — CI/CD Pipeline

**Why Option A (Jenkins) over Option B (Dashboard):**
The framework has no real run history yet. A trend dashboard built on no data is cosmetic. CI is the machine that *generates* the data. Build the engine first — the instrument panel follows. The `check-flaky.js` script already reads that history once it accumulates.

### Pipeline Overview

Three modes, one `Jenkinsfile`, one `RUN_MODE` parameter controls which stages fire:

#### PR (`RUN_MODE=pr`)
Triggered by webhook on `pull_request` (opened / synchronize / reopened).

| Stage | What runs | Target time |
|---|---|---|
| Lint & Type Check | ESLint + tsc --noEmit | < 30s |
| API Tests | All `@api` tests, headless | < 90s |
| Smoke Suite | All `@smoke` tests, chromium | < 2 min |

Blocks merge on failure. Posts commit status check to GitHub (✅/❌ badge on PR).

#### Push (`RUN_MODE=push`)
Triggered on push to `main` or `develop`. Same as PR, plus cross-browser smoke (chromium + firefox in parallel).

#### Nightly (`RUN_MODE=nightly`)
Cron: `0 2 * * 1-5` (Mon–Fri 02:00 UTC). 4-way parallel execution:

```
API — Full   UI Shard 1/2   UI Shard 2/2   E2E
  ~90s           ~3 min         ~3 min      ~4 min
              wall clock ~4 min total
```

UI tests sharded with `--shard=1/2` and `--shard=2/2`. Playwright splits by file automatically — no manual grouping needed.

### Jenkins Setup

**Prerequisites:** Jenkins LTS 2.440+, plugins: Pipeline, Job DSL, Generic Webhook Trigger, HTML Publisher, Email Extension, AnsiColor, Timestamper. Node.js 20 on the `qa-node` agent label.

**Step 1 — Credentials** (Manage Jenkins → Credentials → Global):

| ID | Value |
|---|---|
| `TESTMU_STAGING_BASE_URL` | `https://staging.testmu.ai` |
| `TESTMU_STAGING_API_BASE_URL` | `https://api.staging.testmu.ai` |
| `TESTMU_STAGING_ADMIN_EMAIL` | QA admin email |
| `TESTMU_STAGING_ADMIN_PASSWORD` | QA admin password |
| `TESTMU_STAGING_API_KEY` | Staging API key |
| `QA_EMAIL_RECIPIENTS` | Comma-separated recipients |
| `GITHUB_TOKEN` | PAT with `repo:status` scope |
| `GITHUB_REPO` | `your-org/testmu-qa-framework` |
| `github-qa-token` | Git credentials for checkout |

**Step 2 — Create jobs via seed script:**
1. Create a Freestyle job: **testmu-qa-seed**
2. Build Step: **Process Job DSLs** → `.jenkins/job-dsl.groovy`
3. Run once → creates `testmu-qa/pr`, `testmu-qa/push`, `testmu-qa/nightly`

**Step 3 — Configure webhooks** (GitHub repo → Settings → Webhooks):
```
PR events:   https://jenkins.example.com/generic-webhook-trigger/invoke?token=TESTMU_PR_WEBHOOK_TOKEN
Push events: https://jenkins.example.com/generic-webhook-trigger/invoke?token=TESTMU_PUSH_WEBHOOK_TOKEN
```

### Artifacts Per Run

| Artifact | Location | Retention |
|---|---|---|
| Playwright HTML report | Jenkins HTML Publisher tab | 20 builds |
| JUnit XML + trend | Jenkins Test Results | 50 builds |
| Allure results zip | Archived artifacts | 20 builds |
| Trace zips (failure only) | Archived artifacts | 30 days |
| Run logs | Archived artifacts | 30 days |
| Flaky report JSON | Archived artifacts | 20 builds |

### Notifications

| Trigger | Who | Content |
|---|---|---|
| Any failure | `QA_EMAIL_RECIPIENTS` | Failure email + trace attachments |
| Nightly pass | `QA_EMAIL_RECIPIENTS` | Daily digest + HTML report |
| PR failure | GitHub commit | ❌ status badge on PR |
| PR success | GitHub commit | ✅ status badge on PR |

### Flaky Test Detection

After every nightly run:
1. `save-history.js` archives `junit.xml` → `reports/history/run-NNNN.xml`
2. `check-flaky.js` scans the last 10 runs and flags tests that alternate pass/fail
3. Output in Jenkins console log + `flaky-report.json` archived as artifact

Run history persists via Jenkins stash/unstash — see `.jenkins/history-stash-pattern.md`.

### Pipeline Design Decisions

**One Jenkinsfile, three modes.** A `RUN_MODE` parameter gates stages. One file to maintain. When npm script names change, one place to update.

**Sharding via `--shard` not test grouping.** New tests get distributed automatically without any manual configuration.

**Email over Slack.** Works out of the box with the Email Extension plugin. Slack is a one-credential addition once the team has a webhook URL.

**GitHub Statuses API over Checks API.** One POST, no GitHub App installation. The PR badge is identical. Checks API is the upgrade path for richer annotations.

**Scripts in plain Node.js.** All four pipeline scripts use only built-ins. Run on any agent with Node 20, no `npm install` required.

---

## Running Tests

```bash
# Install
npm install
npx playwright install --with-deps

# Local smoke check (fast)
npm run test:smoke

# API tests only — no browser
npm run test:api

# Full regression
npm run test

# Cross-browser smoke (chromium + firefox)
npm run test:cross-browser

# Simulate PR pipeline locally
npm run ci:pr

# Simulate nightly pipeline locally
npm run ci:nightly

# Debug a failing test with trace viewer
npm run test:debug -- tests/ui/login.spec.ts

# Open HTML report
npm run report
```

---

## Environment Setup

Copy `.env.example` → `.env.local` and fill in:

```
ENV=staging

BASE_URL=https://staging.testmu.ai
API_BASE_URL=https://api.staging.testmu.ai
ADMIN_EMAIL=
ADMIN_PASSWORD=
API_KEY=
```

Switch environments:

```bash
ENV=local npm run test
ENV=production npm run test:smoke
```

---

## Selector Strategy

All selectors use `data-testid` as the primary contract — owned by the QA agreement, can only change deliberately. Fallback: semantic locators (`getByRole`, `getByLabel`) — accessibility-aligned and stable.

Raw CSS selectors and XPath are **banned in test files**. If unavoidable, they belong in the page object, not the test.

---

## Flaky Test Policy

1. A test that fails 2+ times non-deterministically gets tagged `@flaky`
2. It moves to `tests/quarantine/` — still runs, but doesn't block CI
3. Owner gets assigned in the issue tracker with a 1-sprint SLA to fix
4. Fixed tests get re-promoted with a passing run count of ≥ 10

> A flaky test is a liability. We track it, we don't ignore it.

---

## Reporting

**Playwright HTML** — `npm run report` — immediate, per-run. Trace viewer and screenshots on failure. Open after any local run.

**Allure** — `npm run report:allure` — trend dashboards, flakiness tracking, pass rate over time. Wired into the nightly CI pipeline.

**Jenkins** — `junit.xml` parsed natively by Jenkins' test result publisher. Historical trend chart built in, no plugin required.

See `reports/sample-report.html` for a sample run showing 3 failures with screenshots, error messages, and trace logs attached.

---

## Contributing

- One POM per page or major component
- All locators defined as class properties — no inline selector strings in tests
- API calls for all test data setup — never click through UI to create state
- Tag every test before merging (`@smoke`, `@regression`, `@api`, or `@e2e`)
- No `page.waitForTimeout()` — use `waitHelpers.ts` or `expect(locator).toBeVisible()`
- Flaky test? Tag `@flaky`, move to `tests/quarantine/`, file an issue
- See `docs/ADR-001-hybrid-strategy.md` and `docs/ADR-002-coverage-architecture.md` for design decisions
- See `docs/test-strategy.md` for coverage rationale, risks, and improvement plan

---

## What's Next

1. **Allure server integration** — wire results zip into a running Allure server for historical trend charts
2. **Slack flaky alerts** — `check-flaky.js` already writes `flaky-report.json`; push it to `#qa-flaky-tests` with owner mentions
3. **`--last-failed` reruns** — replay only the tests that failed in the previous PR run rather than the full smoke suite
4. **Ephemeral Jenkins agents** — migrate from persistent `qa-node` to Kubernetes Plugin for on-demand agents
5. **Test analytics dashboard (Option B)** — once 20+ nightly runs have accumulated, build a Grafana view on top of `flaky-report.json` and JUnit history
