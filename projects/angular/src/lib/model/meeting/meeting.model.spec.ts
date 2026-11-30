import {Meeting, MeetingImpl, MeetingStates, MEET_ID_PATTERN} from './meeting.model';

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

describe('MeetingImpl approval', () => {
    const base = {
        _id: '650c2e653df25edacb51bd3b', date_start: '2026-11-28T08:00:00Z', date_end: '2026-11-29T18:00:00Z',
        organizer_id: '', state: MeetingStates.ANNOUNCED,
        added_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z',
    } as Meeting;

    it('counts meetings without approval as approved', () => {
        const meeting = new MeetingImpl(base);
        expect(meeting.approval).toBeUndefined();
        expect(meeting.isApproved()).toBeTrue();
        expect(meeting.isPending()).toBeFalse();
    });

    it('keeps the review fields', () => {
        const meeting = new MeetingImpl({...base, approval: 'REJECTED', approval_note: 'Datum fehlt', approved_by: 'admin-1', approved_at: '2026-11-30T08:00:00Z', created_by: 'user-1'});
        expect(meeting.isRejected()).toBeTrue();
        expect(meeting.isApproved()).toBeFalse();
        expect(meeting.approval_note).toBe('Datum fehlt');
        expect(meeting.approved_at).toBe('2026-11-30T08:00:00Z');
        expect(meeting.created_by).toBe('user-1');
        expect(new MeetingImpl({...base, approval: 'PENDING'}).isPending()).toBeTrue();
    });

    it('validates meet_ids like the meeting-service', () => {
        expect(MEET_ID_PATTERN.test('BGF26')).toBeTrue();
        expect(MEET_ID_PATTERN.test('bgf26')).toBeFalse();
        expect(MEET_ID_PATTERN.test('BG')).toBeFalse();
        expect(MEET_ID_PATTERN.test('ABCDEFGHIJKLM')).toBeFalse();
    });
});
