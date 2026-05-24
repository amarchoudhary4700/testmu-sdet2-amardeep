# AI Usage Log

**Project:** TestMu QA Framework — Tasks 1, 2, 3
**Engineer:** Amar

Every AI tool used across the three tasks, what it was asked to do, and what it produced.

---

## Tool: Claude (Anthropic) — claude.ai

All work across Tasks 1, 2, and 3 was done with Claude Sonnet via claude.ai chat.

---

### Task 1 — Scaffold and Architecture

| Prompt / Task | What Claude produced | What I reviewed / changed |
|---|---|---|
| "Generate a clean Playwright TS folder structure for a hybrid UI+API framework with separation of concerns" | Full directory tree, `README.md` skeleton, `ADR-001-hybrid-strategy.md` with 6 architectural decisions | Verified the ADR decisions matched the brief. Changed CI reference from GitHub Actions to Jenkins per project requirement. |
| "Write playwright.config.ts with multi-project setup: api, ui, e2e, auth-setup" | `playwright.config.ts` with 4 projects, `storageState`, `retries`, reporters | Confirmed project names matched the folder structure. Added `cross-browser` projects in Task 2. |
| "Write the auth setup file and custom fixtures (apiClient, testUser)" | `fixtures/auth.setup.ts`, `fixtures/index.ts` with typed fixtures and teardown | Reviewed teardown logic; confirmed `testUser` cleanup used `.catch()` for best-effort, not hard fail. |

---

### Task 2 — Framework Architecture and Test Coverage

| Prompt / Task | What Claude produced | What I reviewed / changed |
|---|---|---|
| "Write a BasePage abstract class that all POMs extend. No assertions, only navigation and wait utilities." | `pages/BasePage.ts` with `goto()`, `waitForPageLoad()`, `waitForToast()`, shared locators | Confirmed no assertions leaked into the base. Verified `abstract get url()` contract. |
| "Write LoginPage, DashboardPage, SuitePage POMs using data-testid selectors" | Three POM files with typed locators, action methods, no raw selectors in method bodies | Checked that locators were defined as class properties, not inline strings. Verified methods returned `this` where appropriate for chaining. |
| "Write a NavBar component object that's composed into pages, not inherited" | `pages/components/NavBar.ts` with links map and `assertActiveLink` | Confirmed composition pattern — NavBar is not a base class. |
| "Write login.json and suite-form.json test data files for data-driven tests" | Two JSON files covering valid, invalid, and validation edge cases | Added `sql-injection-attempt` case to login.json manually — the generated set covered form UX but not security edge cases. |
| "Write a typed ApiClient with namespaced resource methods and readable error messages" | `utils/api/ApiClient.ts` with users, suites, runs, auth namespaces, `rawRequest` escape hatch | Verified `rawRequest` was available for 4xx/5xx assertion tests. Added `auth.loginRaw` method for returning the raw response in auth tests. |
| "Write a lightweight schema validator that doesn't need Zod or Ajv" | `utils/api/schemaValidator.ts` with field-level type, required, enum, pattern checks | Reviewed that schema errors included the field name and actual vs expected type. |
| "Write retry, logger, customAssertions, waitHelpers utilities" | All four files with `retry()`, `retryAssertion()`, `timed()`, `assertResponseTime()`, `fillAndWaitForRequest()` | Confirmed `retry` used exponential backoff. Added `waitForStableText` use case note in `waitHelpers.ts`. |
| "Write login, dashboard, suite-form UI test specs. Data-driven over JSON, tagged correctly." | Three spec files with ~20 tests, parameterised `for` loops over JSON data | Reviewed tag coverage — added `@cross-browser` tag and cross-browser describe block to `login.spec.ts` manually. |
| "Write API CRUD, auth, and error handling specs with schema validation and response time assertions" | `suites.spec.ts` and `auth.spec.ts` with 14 API tests | Verified `assertResponseTime` thresholds were realistic (500ms GET, 1000ms POST) not arbitrary. |
| "Write the E2E integration spec — API create → UI verify and reversed" | `tests/e2e/suite-api-ui-sync.spec.ts` with 4 hybrid tests | Confirmed all 4 tests had proper teardown (API delete in `afterAll` or inline). |
| "Write sample-report.html showing passing and failing runs with screenshots and trace log" | Interactive HTML report with 3 failure panels, error messages, screenshot mockups, trace log | Verified the failure details matched realistic test output (error messages, trace timing). |
| "Write test-strategy.md covering coverage decisions, what's next, top 3 risks" | Full strategy doc with rationale, risk analysis, what I'd cover next | Expanded Risk 2 (debounce flakiness) and Risk 3 (auth token expiry) with more specific mitigations. |

---

### Task 3 — CI/CD Pipeline

| Prompt / Task | What Claude produced | What I reviewed / changed |
|---|---|---|
| "Rewrite the Jenkinsfile as a production-grade declarative pipeline: 3 modes, parallel stages, UI sharding, notifications, artifact publishing" | Full `Jenkinsfile` with PR/push/nightly modes, 4-way parallel nightly, `--shard=1/2`, email notifications, GitHub status check calls, `groovyTemplate` helper | Reviewed credential IDs — confirmed they matched what I'd store in Jenkins. Adjusted `cleanWs` settings to not wipe workspace on failure (want traces available for debugging). |
| "Write a Job DSL seed script that creates all 3 pipeline jobs" | `.jenkins/job-dsl.groovy` with Generic Webhook Trigger config for PR and push jobs | Verified webhook token names matched Jenkinsfile references. |
| "Write post-github-status.js using only Node built-ins (no deps)" | `scripts/post-github-status.js` with clean error handling and a graceful skip when env vars are missing | Added a comment explaining why Statuses API over Checks API. |
| "Write print-summary.js that parses junit.xml and prints a box-style console summary" | `scripts/print-summary.js` with regex parsing, box output, failed test list | Verified the regex handles multiple `<testsuite>` blocks (parallel shards each write their own). |
| "Write check-flaky.js that scans historical junit.xml files and flags tests that alternate pass/fail" | `scripts/check-flaky.js` with configurable window and threshold, machine-readable JSON output | Reviewed the "flaky" definition — confirmed it requires *alternations* (pass→fail or fail→pass) not just having at least one failure. |
| "Write save-history.js that archives junit.xml with pruning" | `scripts/save-history.js` with padded numbering, MAX_HISTORY pruning | Confirmed exit 0 when no junit.xml exists (first run should not fail). |
| "Write the Jenkins history stash pattern doc" | `.jenkins/history-stash-pattern.md` with stash/unstash snippet and S3 fallback for ephemeral agents | Added S3 alternative note manually — the generated doc only covered persistent agents. |
| "Write email HTML templates for pass and fail notifications" | `.jenkins/email-templates/email-fail.html` and `email-pass.html` | Reviewed that `{{PLACEHOLDER}}` tokens matched what `groovyTemplate()` in Jenkinsfile replaces. |
| "Write README.md: architecture, setup, design decisions, what's next" | Full README with setup table, pipeline diagram, artifacts table, notifications table, 5 design decisions, 5 next steps | Edited design decision #3 (Slack vs email) to be more direct about why email first. |

---

## Summary

**Total AI-assisted files:** ~40 files across 3 tasks

**What AI did well:**
- Consistent naming conventions and code style across all files
- Boilerplate-heavy but pattern-clear code (POM classes, fixture setup/teardown)
- Comprehensive edge case coverage in test data JSON
- Structured documentation (ADRs, strategy doc)

**What required manual review / addition:**
- Security edge cases in test data (SQL injection test)
- Realistic performance thresholds vs arbitrary numbers
- `@cross-browser` tag and cross-browser test block
- S3 fallback for ephemeral Jenkins agents
- Design decision rationale depth in README
