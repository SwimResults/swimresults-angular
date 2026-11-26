import {EnvironmentProviders, InjectionToken, inject, makeEnvironmentProviders} from '@angular/core';

/** Base URLs of the SwimResults services, each ending with "/" (e.g. "https://api.swimresults.de/meeting/v1/"). */
export interface SwimResultsApiUrls {
    athlete_service: string;
    meeting_service: string;
    start_service: string;
    user_service: string;
    import_service: string;
}

export interface SwimResultsApiConfig {
    /** Same shape as `environment.api_urls` in the apps; services that are not used may be left out. */
    apiUrls: Partial<SwimResultsApiUrls>;
    /**
     * Returns the value of the Authorization header (e.g. "Bearer …") or null.
     * Only needed where requests bypass Angular's HttpClient interceptors (the import SSE stream).
     */
    authHeader?: () => string | null;
}

export const SWIMRESULTS_API_CONFIG = new InjectionToken<SwimResultsApiConfig>('SWIMRESULTS_API_CONFIG');

/**
 * Configures the SwimResults API clients:
 * `providers: [provideHttpClient(...), provideSwimResultsApi({apiUrls: environment.api_urls})]`
 */
export function provideSwimResultsApi(config: SwimResultsApiConfig): EnvironmentProviders {
    return makeEnvironmentProviders([{provide: SWIMRESULTS_API_CONFIG, useValue: config}]);
}

/** Base URL of a service; must run in an injection context (field initializer / constructor). */
export function injectApiUrl(service: keyof SwimResultsApiUrls): string {
    const config = inject(SWIMRESULTS_API_CONFIG, {optional: true});
    if (!config) {
        throw new Error('SwimResults API is not configured: add provideSwimResultsApi({apiUrls: …}) to the app providers');
    }
    const url = config.apiUrls[service];
    if (!url) {
        console.warn(`[swimresults] no URL configured for ${service}`);
        return '';
    }
    return url;
}
