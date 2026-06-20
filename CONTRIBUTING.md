# Contributing

## Local checks

```bash
npm install
npm run check
npm run lint
npm run format:check
```

## Pull request expectations

- Keep generation resumable.
- Avoid logging raw row data by default.
- Do not add external API dependencies without a config flag.
- Keep OAuth scopes documented.
- Prefer batched sheet writes where practical.
- Document new config keys in `docs/CONFIGURATION.md`.
- Keep public verification output minimal.
