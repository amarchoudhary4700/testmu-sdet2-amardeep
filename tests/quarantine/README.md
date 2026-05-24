# Quarantine

Tests in this folder are tagged `@flaky` and run in isolation.

They **do not block CI** but they **do still run** — every nightly.

## Policy

| Step | Action |
|---|---|
| Test fails 2+ times non-deterministically | Tag `@flaky`, move here |
| Owner assigned in issue tracker | 1-sprint SLA to fix |
| Fixed | Move back to original folder, tag removed |
| Promotion requirement | ≥ 10 consecutive passing runs |

## Why quarantine instead of delete?

Deleting a flaky test removes signal silently.
A flaky test means *something real is unstable* — the app, the test, or the environment.
Quarantine tracks it with an owner and a deadline.

## Current quarantined tests

_(none — this is a fresh framework)_
