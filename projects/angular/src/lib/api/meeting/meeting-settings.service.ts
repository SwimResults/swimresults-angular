import {Injectable, inject} from '@angular/core';
import {HttpClient, HttpErrorResponse} from '@angular/common/http';
import {Observable, catchError, map, of, throwError} from 'rxjs';
import {injectApiUrl} from '../../config';
import {BaseService} from '../base.service';
import {MeetingSettings, MeetingSettingsConflict, MeetingSettingsInfo} from '../../model/meeting/meeting-settings.model';

/**
 * Versioned settings documents per meeting and kind (meeting-service `/meeting/meet/{meet_id}/settings`). Needs a
 * token of an admin or a manager of the meeting.
 *
 * Unlike `ApiService`, errors other than the ones handled here are passed on as the original `HttpErrorResponse`, so
 * callers can tell offline (`status` 0) from not allowed (401/403).
 */
@Injectable({
  providedIn: 'root'
})
export class MeetingSettingsService extends BaseService {
  private http = inject(HttpClient);

  constructor() {
    super('MeetingSettingsService', injectApiUrl('meeting_service'));
  }

  private url(meetId: string, kind?: string): string {
    const base = this.API_URL + 'meeting/meet/' + encodeURIComponent(meetId) + '/settings';
    return kind === undefined ? base : base + '/' + encodeURIComponent(kind);
  }

  /** The meeting's settings documents without data (cheap, for polling). */
  public list(meetId: string): Observable<MeetingSettingsInfo[]> {
    return this.http.get<MeetingSettingsInfo[] | null>(this.url(meetId)).pipe(map(list => list ?? []));
  }

  /** One settings document, or `null` if the meeting has none of this kind. */
  public get<T = unknown>(meetId: string, kind: string): Observable<MeetingSettings<T> | null> {
    return this.http.get<MeetingSettings<T>>(this.url(meetId, kind)).pipe(
      catchError((error: HttpErrorResponse) => error.status === 404 ? of(null) : throwError(() => error)),
    );
  }

  /**
   * Stores `data` if `version` is the server's version (`0`: none stored yet). Emits the stored document with the new
   * version. Fails with `MeetingSettingsConflict` (carrying the server's document) if the version differs.
   */
  public put<T = unknown>(meetId: string, kind: string, version: number, data: T): Observable<MeetingSettings<T>> {
    return this.http.put<MeetingSettings<T>>(this.url(meetId, kind), {version, data}).pipe(
      catchError((error: HttpErrorResponse) => {
        const current = error.status === 409 ? error.error?.current : undefined;
        return throwError(() => current ? new MeetingSettingsConflict<T>(current, error.error?.message) : error);
      }),
    );
  }

  /** Deletes a settings document. Emits `false` if there was none. */
  public delete(meetId: string, kind: string): Observable<boolean> {
    return this.http.delete(this.url(meetId, kind)).pipe(
      map(() => true),
      catchError((error: HttpErrorResponse) => error.status === 404 ? of(false) : throwError(() => error)),
    );
  }
}
