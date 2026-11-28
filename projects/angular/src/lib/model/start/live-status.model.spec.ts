import {LiveStatus, LiveStatusImpl} from './live-status.model';

// Go sends null for unset optional fields; the generated types say "absent"
function status(fields: Partial<Record<keyof LiveStatus, unknown>>): LiveStatus {
    return {
        meeting: 'IESC26', meeting_state: 'RUNNING', server_time: '2026-11-28T10:00:00Z', time_zone: 'Europe/Berlin',
        type: 'NONE', starts_at: null, message: null, current: null, next: null, event: null, heat_count: 0,
        warnings: null, last_data_at: null, data_delayed: false, ...fields,
    } as unknown as LiveStatus;
}

const heat = {_id: '65090ef59c01934b665a9bd4', meeting: 'IESC26', event: 5, number: 3,
    start_estimation: '2026-11-28T09:50:00Z', start_delay_estimation: '2026-11-28T09:52:00Z',
    start_at: '2026-11-28T09:52:00Z', finished_at: '0001-01-01T00:00:00Z'};

describe('LiveStatusImpl', () => {
    it('handles nulls from the server', () => {
        const s = new LiveStatusImpl(status({}));
        expect(s.message).toBeUndefined();
        expect(s.current).toBeUndefined();
        expect(s.event).toBeUndefined();
        expect(s.startsAt).toBeUndefined();
        expect(s.lastDataAt).toBeUndefined();
        expect(s.warnings).toEqual([]);
        expect(s.hasWarnings()).toBeFalse();
        expect(s.getBarMode()).toBe('NONE');
        expect(s.getDataAgeMinutes()).toBeUndefined();
        expect(s.getStartsAtTime()).toBe('');
        expect(s.getStartsAtDayOffset()).toBeUndefined();
    });

    it('picks the bar mode by the shared display rule', () => {
        const mode = (f: Partial<Record<keyof LiveStatus, unknown>>) => new LiveStatusImpl(status(f)).getBarMode();
        expect(mode({type: 'HEAT', current: heat})).toBe('HEAT');
        expect(mode({type: 'HEAT'})).toBe('NONE');
        expect(mode({type: 'BREAK', starts_at: '2026-11-28T13:00:00Z'})).toBe('STATUS');
        expect(mode({type: 'BEFORE_START'})).toBe('STATUS');
        expect(mode({type: 'DAY_END'})).toBe('STATUS');
        expect(mode({type: 'END'})).toBe('STATUS');
        expect(mode({type: 'BREAK', message: {text: 'Siegerehrung', mode: 'REPLACE', updated_at: '2026-11-28T09:00:00Z'}})).toBe('MESSAGE');
        expect(mode({type: 'HEAT', current: heat, message: {text: 'Info', mode: 'INFO', updated_at: '2026-11-28T09:00:00Z'}})).toBe('HEAT');
        expect(mode({type: 'HEAT', current: heat, message: {text: '', mode: 'REPLACE', updated_at: '2026-11-28T09:00:00Z'}})).toBe('HEAT');
    });

    it('keeps heat, event and warnings', () => {
        const s = new LiveStatusImpl(status({
            type: 'HEAT', current: heat, heat_count: 4, warnings: ['Nur Bahn 1'], data_delayed: true,
            message: {text: 'Siegerehrung', mode: 'INFO', updated_at: '2026-11-28T09:00:00Z'},
            event: {_id: '65090ef59c01934b665a9bd3', number: 5, distance: 100, style: {_id: '64f0926ebdaab70007122eb5', name: 'BUTTERFLY'},
                final: {}, part: {number: 1}, added_at: '2023-09-19T03:01:09.904Z', updated_at: '0001-01-01T00:00:00Z'},
        }));
        expect(s.current?.number).toBe(3);
        expect(s.event?.style.name).toBe('BUTTERFLY');
        expect(s.heatCount).toBe(4);
        expect(s.hasWarnings()).toBeTrue();
        expect(s.hasInfoMessage()).toBeTrue();
        expect(s.dataDelayed).toBeTrue();
    });

    it('formats times in the meeting time zone with leading zeros', () => {
        // 08:05 UTC = 09:05 CET
        const s = new LiveStatusImpl(status({type: 'BREAK', starts_at: '2026-11-28T08:05:00Z'}));
        expect(s.getStartsAtTime()).toBe('09:05');
        expect(s.getUpdatedAtTime()).toBe('11:00');
        // summer time: 07:30 UTC = 09:30 CEST
        expect(s.formatTime(new Date('2026-06-01T07:30:00Z'))).toBe('09:30');
    });

    it('counts calendar days in the meeting time zone', () => {
        const fetched = new Date('2026-11-28T10:00:00Z');
        const offset = (startsAt: string, server = '2026-11-28T10:00:00Z') =>
            new LiveStatusImpl(status({type: 'DAY_END', starts_at: startsAt, server_time: server}), fetched)
                .getStartsAtDayOffset(fetched);
        expect(offset('2026-11-28T18:00:00Z')).toBe(0);
        expect(offset('2026-11-29T08:00:00Z')).toBe(1);
        expect(offset('2026-12-05T08:00:00Z')).toBe(7);
        // a month later on the same day of month (the old web app took this for "today")
        expect(offset('2026-12-28T08:00:00Z')).toBe(30);
        // 23:30 UTC on the 28th is already the 29th in Berlin
        expect(offset('2026-11-28T23:30:00Z')).toBe(1);
        // at 23:30 Berlin (22:30 UTC), 00:30 Berlin is tomorrow
        expect(offset('2026-11-28T23:30:00Z', '2026-11-28T22:30:00Z')).toBe(1);
        expect(new LiveStatusImpl(status({starts_at: '2026-11-28T18:00:00Z'})).getStartsAtWeekday()).toBe('Samstag');
        expect(new LiveStatusImpl(status({starts_at: '2026-11-28T18:00:00Z'})).getStartsAtWeekday('en-US')).toBe('Saturday');
    });

    it('computes the data age against the server clock', () => {
        // device clock is 5 minutes behind the server
        const fetched = new Date('2026-11-28T09:55:00Z');
        const s = new LiveStatusImpl(status({type: 'HEAT', current: heat, last_data_at: '2026-11-28T09:56:00Z'}), fetched);
        expect(s.getDataAgeMinutes(fetched)).toBe(4);
        expect(s.getDataAgeMinutes(new Date('2026-11-28T09:57:30Z'))).toBe(6);
        expect(s.serverNow(fetched).toISOString()).toBe('2026-11-28T10:00:00.000Z');
    });
});
