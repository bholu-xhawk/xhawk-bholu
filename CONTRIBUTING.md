# Contributing

## Prepare a focused change

- Use Node 20, matching `.nvmrc` and CI.
- Keep each change small, clearly named, and limited to the problem it solves.
- Update the relevant tests and documentation when behavior, workflows, or commands change.

## Validate before opening a pull request

Run the root commands that CI runs for every branch and pull request:

```sh
npm run start
npm test
```

These root commands provide CI parity. The root `npm test` script is a placeholder and does
not provide application-level coverage, so run package checks for the areas you touched.

For web changes:

```sh
npm --prefix apps/web run build
npm --prefix apps/web run lint
npm --prefix apps/web test
```

For API changes:

```sh
npm --prefix apps/api test
```

Run only the package checks that apply to your change, and note any checks that were not
applicable in the pull request description.

## Pull request checklist

- [ ] The diff is focused and does not include unrelated files or generated artifacts.
- [ ] Tests and documentation were added or updated where relevant.
- [ ] The root CI-parity commands passed, or any failure is explained.
- [ ] Relevant web or API package checks passed, or non-applicable checks are listed.
- [ ] The pull request description explains the change, why it is needed, and how it was
      validated.
- [ ] CI is passing before requesting human review.
- [ ] A human reviewer has enough context to review the change safely.
