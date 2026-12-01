import type * as ApiMeeting from '@swimresults/api/meeting';

/**
 * A versioned settings document of a meeting, one per `kind` (e.g. `lineup-rules`, `display`). The server never
 * interprets `data`; `T` is the shape the owning client defines.
 */
export type MeetingSettings<T = unknown> = Omit<ApiMeeting.MeetingSettings, 'data'> & {
  data: T;
};

/** A settings document without its data, as listed for polling. */
export type MeetingSettingsInfo = ApiMeeting.MeetingSettingsInfo;

/**
 * Thrown by `MeetingSettingsService.put` when the server has a different version than the one sent (409). `current`
 * is the stored document: load it, or overwrite it by sending your data again with `current.version`.
 */
export class MeetingSettingsConflict<T = unknown> extends Error {
  constructor(readonly current: MeetingSettings<T>, message?: string) {
    super(message || `settings were changed in the meantime (server version ${current.version})`);
    this.name = 'MeetingSettingsConflict';
  }
}
