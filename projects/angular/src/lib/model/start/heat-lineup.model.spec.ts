import {lineupEntryOf} from './heat-lineup.model';
import {Start} from './start.model';

describe('lineupEntryOf', () => {
    const start = {
        _id: 'a'.repeat(24), heat_number: 2, lane: 4, athlete: 'b'.repeat(24), athlete_name: 'Anna Muster',
        athlete_year: 2011, athlete_team: '0'.repeat(24), athlete_team_name: 'SV Test', style: 'BACKSTROKE',
    } as Start;

    it('keeps the start as it is', () => {
        expect(lineupEntryOf(start)).toEqual({
            lane: 4, athlete: 'b'.repeat(24), athlete_name: 'Anna Muster', athlete_year: 2011,
            athlete_team_name: 'SV Test', style: 'BACKSTROKE',
        });
    });

    it('drops zero ObjectIDs', () => {
        expect('athlete_team' in lineupEntryOf(start)).toBeFalse();
    });

    it('moves the start and changes or clears its style', () => {
        expect(lineupEntryOf(start, {lane: 6, style: 'BUTTERFLY'})).toEqual(jasmine.objectContaining({lane: 6, style: 'BUTTERFLY'}));
        expect('style' in lineupEntryOf(start, {style: ''})).toBeFalse();
    });
});
