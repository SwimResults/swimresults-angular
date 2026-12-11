import {Start, StartImpl} from './start.model';

describe('StartImpl', () => {
    // Go services omit zero values (omitempty): lane 0, no results, etc. are absent in the JSON
    const minimal = {
        _id: '650c2e653df25edacb51bd3b', heat_number: 0, athlete: '', athlete_team: '',
        heat: {_id: '', start_estimation: '', start_delay_estimation: '', start_at: '', finished_at: ''},
        disqualification: {_id: '', announcement_time: '', added_at: ''},
        added_at: '2023-09-19T03:01:09.904Z', updated_at: '2023-09-19T03:01:09.904Z',
    } as Start;

    it('turns absent omitempty fields into Go zero values', () => {
        const s = new StartImpl(minimal);
        expect(s.lane).toBe(0);
        expect(s.event).toBe(0);
        expect(s.meeting).toBe('');
        expect(s.is_relay).toBeFalse();
        expect(s.results).toEqual([]);
        expect(s.ranks).toEqual([]);
        expect(s.rank).toBe(0);
    });

    it('finds the place in a ranking', () => {
        const s = new StartImpl({
            ...minimal,
            rank: 1,
            ranks: [
                {_id: '', rank: 4, ranking_id: 'open', added_at: '', updated_at: ''},
                {_id: '', rank: 1, ranking_id: 'junior', added_at: '', updated_at: ''},
                {_id: '', rank: 0, ranking_id: 'masters', added_at: '', updated_at: ''},
            ],
        });
        expect(s.rankIn('open')).toBe(4);
        expect(s.rankIn('junior')).toBe(1);
        expect(s.rankIn('masters')).toBe(0);
        expect(s.rankIn('other')).toBeUndefined();
    });

    it('sorts lap times by meters and keeps the final result (no lap_meters) last', () => {
        const s = new StartImpl({
            ...minimal,
            results: [
                {result_type: 'result_list', time: 61_230_000_000, added_at: '2023-09-19T10:05:00Z'},
                {result_type: 'lap', lap_meters: 50, time: 29_000_000_000, added_at: '2023-09-19T10:04:00Z'},
                {result_type: 'lap', lap_meters: 25, time: 14_000_000_000, added_at: '2023-09-19T10:03:00Z'},
            ],
        });
        const laps = [...s.getLapTimes()].map(r => r.lap_meters);
        expect(laps).toEqual([25, 50]);
        expect(s.results[s.results.length - 1].result_type).toBe('result_list');
    });
});
