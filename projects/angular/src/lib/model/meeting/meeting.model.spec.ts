import {Meeting, MeetingImpl, MeetingStates} from './meeting.model';

describe('MeetingImpl', () => {
    const base = {
        _id: '650c2e653df25edacb51bd3b', date_start: '2026-11-28T08:00:00Z', date_end: '2026-11-29T18:00:00Z',
        organizer_id: '', state: MeetingStates.RUNNING,
        added_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z',
    } as Meeting;

    it('keeps the course', () => {
        expect(new MeetingImpl({...base, course: 'SCM'}).course).toBe('SCM');
        expect(new MeetingImpl({...base, course: 'LCM'}).course).toBe('LCM');
    });

    it('leaves the course undefined when the API omits it', () => {
        expect(new MeetingImpl(base).course).toBeUndefined();
    });
});
