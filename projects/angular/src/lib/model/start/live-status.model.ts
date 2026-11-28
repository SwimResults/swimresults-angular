import type * as ApiStart from '@swimresults/api/start';
import type * as ApiMeeting from '@swimresults/api/meeting';
import {HeatImpl} from "./heat.model";
import {MeetingEventImpl} from "../meeting/meeting-event.model";

export type LiveStatus = ApiStart.LiveStatus;
export type LiveStatusType = ApiStart.LiveStatusType;
export type LiveMessage = ApiStart.LiveMessage;
export type LiveMessageMode = ApiStart.LiveMessageMode;
export type LiveMessageRequest = ApiStart.LiveMessageRequest;

/**
 * What the live bar shows, by the display rule shared by all apps:
 * - `MESSAGE`: a manual message with mode `REPLACE`
 * - `STATUS`: the translated status (`BEFORE_START`, `BREAK`, `DAY_END`, `END`), using `startsAt`
 * - `HEAT`: event, heat `current.number / heatCount` and times; add a warning sign if `dataDelayed`
 * - `NONE`: nothing to show
 */
export type LiveBarMode = 'MESSAGE' | 'STATUS' | 'HEAT' | 'NONE';

const STATUS_TYPES: LiveStatusType[] = ['BEFORE_START', 'BREAK', 'DAY_END', 'END'];
const DAY_MS = 24 * 60 * 60 * 1000;

function toDate(s: string | null | undefined): Date | undefined {
    if (!s || s.startsWith('0001-01-01')) return undefined; // Go zero time = not set
    const d = new Date(s);
    return isNaN(d.getTime()) ? undefined : d;
}

/**
 * View model for GET start/live/meet/:meeting. All times are formatted in `timeZone` (Europe/Berlin), and ages
 * are computed against the server clock, so a wrong device clock or time zone doesn't matter.
 */
export class LiveStatusImpl {
    meeting: string;
    meetingState: string;
    serverTime: Date;
    timeZone: string;
    type: LiveStatusType;
    startsAt?: Date;
    message?: LiveMessage;
    current?: HeatImpl;
    next?: HeatImpl;
    event?: MeetingEventImpl;
    heatCount: number;
    warnings: string[];
    lastDataAt?: Date;
    dataDelayed: boolean;
    /** device time when the status was received */
    fetchedAt: Date;

    /** server clock minus device clock, in ms */
    private readonly clockOffset: number;

    constructor(status: LiveStatus, fetchedAt: Date = new Date()) {
        this.meeting = status.meeting ?? '';
        this.meetingState = status.meeting_state ?? '';
        this.fetchedAt = fetchedAt;
        this.serverTime = toDate(status.server_time) ?? fetchedAt;
        this.clockOffset = this.serverTime.getTime() - fetchedAt.getTime();
        this.timeZone = status.time_zone || 'Europe/Berlin';
        this.type = status.type ?? 'NONE';
        this.startsAt = toDate(status.starts_at);
        this.message = status.message?.text ? status.message : undefined;
        this.current = status.current ? new HeatImpl(status.current) : undefined;
        this.next = status.next ? new HeatImpl(status.next) : undefined;
        // start-service sends meeting-service's Event unchanged; the start spec has a copy of the schema
        this.event = status.event ? new MeetingEventImpl(status.event as ApiMeeting.Event) : undefined;
        this.heatCount = status.heat_count ?? 0;
        this.warnings = status.warnings ?? [];
        this.lastDataAt = toDate(status.last_data_at);
        this.dataDelayed = status.data_delayed ?? false;
    }

    getBarMode(): LiveBarMode {
        if (this.message?.mode === 'REPLACE') return 'MESSAGE';
        if (STATUS_TYPES.includes(this.type)) return 'STATUS';
        if (this.type === 'HEAT' && this.current) return 'HEAT';
        return 'NONE';
    }

    /** a manual message shown in addition (live screen banner) */
    hasInfoMessage(): boolean {
        return this.message?.mode === 'INFO';
    }

    hasWarnings(): boolean {
        return this.warnings.length > 0;
    }

    /** the current server time, derived from the device clock and the offset at fetch time */
    serverNow(now: Date = new Date()): Date {
        return new Date(now.getTime() + this.clockOffset);
    }

    /** whole minutes since the timing system last sent data; undefined if it never did */
    getDataAgeMinutes(now: Date = new Date()): number | undefined {
        if (!this.lastDataAt) return undefined;
        return Math.max(0, Math.floor((this.serverNow(now).getTime() - this.lastDataAt.getTime()) / 60000));
    }

    /** "09:05" in the meeting's time zone */
    formatTime(d: Date): string {
        return new Intl.DateTimeFormat('de-DE', {
            hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: this.timeZone,
        }).format(d);
    }

    getStartsAtTime(): string {
        return this.startsAt ? this.formatTime(this.startsAt) : '';
    }

    /** time of the last successful fetch, for "Aktualisiert {time}" */
    getUpdatedAtTime(): string {
        return this.formatTime(this.serverTime);
    }

    /**
     * Calendar days from today to `startsAt` in the meeting's time zone: 0 today, 1 tomorrow, …;
     * undefined without `startsAt`. Use it to pick "morgen" or a weekday.
     */
    getStartsAtDayOffset(now: Date = new Date()): number | undefined {
        if (!this.startsAt) return undefined;
        return Math.round((this.dayNumber(this.startsAt) - this.dayNumber(this.serverNow(now))) / DAY_MS);
    }

    /** weekday of `startsAt` in the meeting's time zone, e.g. "Samstag" */
    getStartsAtWeekday(locale: string = 'de-DE'): string {
        if (!this.startsAt) return '';
        return new Intl.DateTimeFormat(locale, {weekday: 'long', timeZone: this.timeZone}).format(this.startsAt);
    }

    /** midnight UTC of the calendar date of `d` in the meeting's time zone */
    private dayNumber(d: Date): number {
        const parts = new Intl.DateTimeFormat('en-US', {
            year: 'numeric', month: 'numeric', day: 'numeric', timeZone: this.timeZone,
        }).formatToParts(d);
        const get = (t: string) => Number(parts.find(p => p.type === t)?.value);
        return Date.UTC(get('year'), get('month') - 1, get('day'));
    }
}
