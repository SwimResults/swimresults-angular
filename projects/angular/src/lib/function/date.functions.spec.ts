import {HeatImpl} from '../model/start/heat.model';

describe('createDateForBerlin', () => {
    const heat = (start_estimation: string, start_delay_estimation: string) =>
        new HeatImpl({start_estimation, start_delay_estimation} as any);

    it('keeps times without a date', () => {
        const old = heat('0000-01-01T08:45:00Z', '2023-12-09T07:40:57.862Z');
        expect(old.getEstimatedStartTime()).toBe('8:45');
        expect(old.getStartDelayEstimationTime()).toBe('8:40');
        expect(old.isDelayed()).toBeFalse();
    });

    it('knows that the zero time is not set', () => {
        expect(heat('0000-01-01T08:45:00Z', '0001-01-01T00:00:00Z').hasStartDelayEstimationTime()).toBeFalse();
    });

    it('converts real dates to German time', () => {
        expect(heat('2026-12-12T07:45:00Z', '2026-07-12T07:45:00Z').getEstimatedStartTime()).toBe('8:45');
        expect(heat('2026-12-12T07:45:00Z', '2026-07-12T07:45:00Z').getStartDelayEstimationTime()).toBe('9:45');
    });
});
