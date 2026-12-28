# xhawk-bholu

## Running tests

Use Node 20, matching `.nvmrc` and the GitHub Actions setup. The root `npm test` script is only a placeholder that prints `No tests specified`, so do not use it as evidence that either application suite passed.

- Web app (Jest, with `apps/web/setupTests.js`):

  ```sh
  npm install --prefix apps/web --no-fund --no-audit
  npm --prefix apps/web test -- --runInBand
  ```

- API app (Vitest):

  ```sh
  npm install --prefix apps/api --no-fund --no-audit
  npm --prefix apps/api test
  ```

  If you are on a branch where the API package has no test files yet, use `npm --prefix apps/api test -- --passWithNoTests` only to confirm the Vitest runner is configured.

## Test Plan

- New Planning State Machine Test Plan: [docs/test_plan_planning_state_machine.md](docs/test_plan_planning_state_machine.md)

## Documentation

- Internal Agent/System Flows index: [docs/README.md](docs/README.md)
