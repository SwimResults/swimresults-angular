# AGENTS.md

Angular workspace with one library, `projects/angular` → `@swimresults/angular`. It holds the API layer shared by
WebApplication and ManagerApplication. Overview, usage and release: [README.md](README.md).

## Where things are

- `projects/angular/src/lib/config.ts`: `provideSwimResultsApi()`, `injectApiUrl()` (replaces each app's `environment.api_urls`)
- `projects/angular/src/lib/model/`: models based on `@swimresults/api` types; `…Impl` view-model classes
- `projects/angular/src/lib/api/<service>/`: HttpClient services, one folder per backend service
- `projects/angular/src/public-api.ts`: everything exported; add new files here

## Commands

```bash
npm run build     # library -> dist/angular
npm run test:ci   # Karma (headless Chrome)
```

## Rules

- **The build stays on Angular 20.0.x**, the WebApplication's version. Never build with a newer Angular than the
  oldest consuming app (partial compilation). Peer range: Angular 20 to 22, so the apps can move up one by one.
- API data types come from `@swimresults/api`. Don't hand-write fields the API already describes; add only UI
  fields or narrower literal types (`Omit<ApiX, 'field'> & {field: …}`).
- Absent `omitempty` fields are Go zero values: use `?? 0 / '' / false / []` where data enters a `…Impl` class.
  Never send `""` for a Go `time.Time` field; omit it.
- **No app code in the library:** no `environment` imports and no auth library. Apps pass configuration in via
  `provideSwimResultsApi`.
- A change visible to the apps needs a release (tag `vX.Y.Z`). In 0.x, breaking changes bump the minor version.
- Commits use the repository owner's git identity. No AI co-author trailers.
