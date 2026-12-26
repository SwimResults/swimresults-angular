# swimresults-angular

Shared Angular code for the SwimResults apps ([WebApplication](https://github.com/SwimResults/WebApplication),
[ManagerApplication](https://github.com/SwimResults/ManagerApplication)), published as
[`@swimresults/angular`](https://www.npmjs.com/package/@swimresults/angular).

**Contents of 0.x:** the API layer the two apps used to keep as identical copies. It has three parts:

- **Models** (`Meeting`, `MeetingEvent`, `Start`, `Heat`, `Result`, `Athlete`, `Team`, `User`, …) based on the
  generated OpenAPI types in [`@swimresults/api`](https://github.com/SwimResults/swimresults-api). App-specific
  parts are added on top (UI-only fields, narrower literal types), along with the `…Impl` view-model classes
  and their logic.
- **HttpClient services** for all five SwimResults services (`EventService`, `StartService`, `HeatService`,
  `ImportFileService`, `UserService`, …).
- **Small helpers** used by the models (`createDateForBerlin`, month names).

**Not yet included:** UI elements (buttons, badges, …) and the auth directives. See [Roadmap](#roadmap).

## Use in an app

```sh
npm install @swimresults/angular
```

```ts
// app.config.ts
import {provideSwimResultsApi} from '@swimresults/angular';

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(withInterceptors([...])),
    provideSwimResultsApi({apiUrls: environment.api_urls}), // {meeting_service: 'https://api.swimresults.de/meeting/v1/', ...}
  ],
};
```

If the app needs `authHeader` (see below), use a factory so the auth service can be injected (ManagerApplication):

```ts
import {SWIMRESULTS_API_CONFIG, SwimResultsApiConfig} from '@swimresults/angular';

export function swimResultsApiConfigFactory(): SwimResultsApiConfig {
  const oAuthService = inject(OAuthService);
  return {
    apiUrls: environment.api_urls,
    authHeader: () => oAuthService.hasValidIdToken() ? oAuthService.authorizationHeader() : null,
  };
}
// providers: [{provide: SWIMRESULTS_API_CONFIG, useFactory: swimResultsApiConfigFactory}]
```

**Tests:** component specs need the configuration too. Provide it for every spec in the Karma `main` file, as
the WebApplication does in `src/test.ts`.

```ts
import {EventService, MeetingEvent} from '@swimresults/angular';

events$ = inject(EventService).getEventsByMeeting('IESC19');
```

- **`apiUrls`** has the same shape as `environment.api_urls` in both apps. Each URL ends with `/`. Services an
  app doesn't use can be left out; calling one then logs a warning.
- **Auth:** requests go through Angular's `HttpClient`, so the app's interceptor adds the token. `authHeader` is
  only needed for the import progress stream (`ImportFileService.openStream`), which uses `fetch`.
- **Errors:** requests fail with an `ApiError`: `status` (0 if offline) and `message`, which is only set if the service
  sent one (`error.message ?? 'own text'`). Exceptions are the file management in `FileService` and
  `MeetingSettingsService`; they pass on Angular's `HttpErrorResponse`.
- **Absent fields:** the Go services omit fields that are `0`, `""`, `false` or empty (`omitempty`). The models
  are typed that way, and the `…Impl` constructors turn absent values into those zero values.

## Development

```sh
npm ci
npm run build        # -> dist/angular
npm run test:ci      # Karma, headless Chrome
npm run watch        # rebuild on change
```

**Testing in an app without publishing:** `npm run build`, then in the app run
`npm install ../../swimresults-angular/dist/angular`. Don't commit that `package.json` change.

**Angular version:** the library is built with **Angular 20.0.4**, the version the WebApplication uses. The peer
range is `^20.0.0 || ^21.0.0 || ^22.0.0`, so each app can move up on its own. Partially compiled Angular libraries must not be built with a newer Angular than the apps
that use them, so raise the build version only after both apps have moved up.

## Releasing

`git tag v0.2.0 && git push origin v0.2.0`. [`release.yml`](.github/workflows/release.yml) then:
1. builds and tests the library
2. publishes `@swimresults/angular` with the tag's version, using npm trusted publishing with provenance
3. creates the GitHub release

Versioning is semver. While in 0.x, a breaking change to an exported model or service bumps the minor version.

**npm setup, done once:**
1. Publish the first version, with a granular token that can bypass 2FA, stored as secret `NPM_TOKEN` on the
   `release` environment.
2. On npmjs.com, add a trusted publisher for `@swimresults/angular`: repository
   `SwimResults/swimresults-angular`, workflow `release.yml`, environment `release`.
3. Delete the `NPM_TOKEN` secret.

## Roadmap

- **Shared UI elements:** buttons, badges and the other `layout/element` components. About 54 files are
  identical in both apps today. This needs agreed theming (SCSS variables) and translation keys first.
- **Auth directives** (`*srIsAdmin`, `*srHasScope`, `*srIsAuthed`), with the auth service passed in by the app.
- **Remove client methods that no app calls,** once both apps use the library.
