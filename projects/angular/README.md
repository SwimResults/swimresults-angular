# @swimresults/angular

Shared Angular API layer for the SwimResults apps:
- models based on [`@swimresults/api`](https://www.npmjs.com/package/@swimresults/api) (the generated OpenAPI types)
- `HttpClient` services for the athlete, meeting, start, user and import services

```ts
providers: [provideHttpClient(), provideSwimResultsApi({apiUrls: environment.api_urls})]
```

```ts
inject(EventService).getEventsByMeeting('IESC19')
```

Documentation: [github.com/SwimResults/swimresults-angular](https://github.com/SwimResults/swimresults-angular#readme)
