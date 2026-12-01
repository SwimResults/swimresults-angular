import type * as ApiStart from '@swimresults/api/start';
import {Start} from './start.model';

export type HeatLineupEntry = ApiStart.HeatLineupEntry;
export type HeatLineupRequest = ApiStart.HeatLineupRequest;

const ZERO_ID = /^0{24}$/;

/** An ObjectID the API sent, or undefined for absent / zero ids (Go sends unset ObjectIDs as 24 zeros). */
function idOrUndefined(id: string | undefined): string | undefined {
    return id && !ZERO_ID.test(id) ? id : undefined;
}

/**
 * The line-up entry that keeps a start as it is; pass `changes` to move it or set its style
 * (`style: ''` = the event's style).
 */
export function lineupEntryOf(start: Start, changes: Partial<Pick<HeatLineupEntry, 'lane' | 'style'>> = {}): HeatLineupEntry {
    const entry: HeatLineupEntry = {
        lane: changes.lane ?? start.lane ?? 0,
        athlete: idOrUndefined(start.athlete),
        athlete_name: start.athlete_name || undefined,
        athlete_year: start.athlete_year || undefined,
        athlete_team: idOrUndefined(start.athlete_team),
        athlete_team_name: start.athlete_team_name || undefined,
        style: (changes.style ?? start.style) || undefined,
    };
    return Object.fromEntries(Object.entries(entry).filter(([, v]) => v !== undefined)) as HeatLineupEntry;
}
