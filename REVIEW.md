# Review rules

This is a personal site with no staging. Merging publishes it, so a real failure is one a visitor sees or one that stops the data jobs.

## Important

- A page that doesn't load, a broken route, or a wrong BTC amount or USD value.
- Losing or misreading holdings that visitors saved in `localStorage`.
- A data job that can overwrite `public/data/` with bad or empty data.
- A secret in the code or logs, wider workflow permissions, or a way for a branch other than `main` to deploy or read `DATA_DEPLOY_KEY`.
- A change that makes `scripts/check.sh`, its tests or the hooks easier to pass.

## How to report

- Give the file and line, and the input or steps that make it fail. Without those, leave it out.
- Skip formatting, types, and failing tests, because CI already checks them.
- Skip the contents of `public/data/`, because jobs generate it.
- Report at most five nits.
