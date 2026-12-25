import {HttpErrorResponse} from '@angular/common/http';

/**
 * What the services of this library fail with. Offline and "not reachable" have `status` 0.
 *
 * `message` is only set if the SwimResults service sent one, so apps can fall back to their own text:
 * `error.message ?? 'Could not be saved'`.
 */
export class ApiError {
    /** message of the service, e.g. "no entry with given id found" */
    readonly message?: string;

    constructor(
        /** HTTP status, 0 without an answer */
        readonly status: number,
        /** body of the answer as it came */
        readonly error?: unknown,
    ) {
        const message = messageOf(error);
        if (message) this.message = message;
    }

    static from(response: HttpErrorResponse): ApiError {
        return new ApiError(response.status, response.error);
    }
}

function messageOf(body: unknown): string | undefined {
    if (typeof body === 'string') {
        // the proxy answers with a HTML page if a service is down
        return body.trimStart().startsWith('<') ? undefined : body;
    }
    // {"message": …} comes from the services, {"error": …} from the login check. Without a connection the body is a
    // ProgressEvent, which has neither.
    const {message, error} = (body ?? {}) as {message?: unknown, error?: unknown};
    return [message, error].find((text): text is string => typeof text === 'string');
}
