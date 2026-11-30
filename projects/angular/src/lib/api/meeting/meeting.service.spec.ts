import {TestBed} from '@angular/core/testing';
import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {provideSwimResultsApi} from '../../config';
import {Meeting, MeetingImpl, MeetingStates} from '../../model/meeting/meeting.model';
import {MeetingService} from './meeting.service';
import {MeetingSeriesService} from './meeting-series.service';

const URL = 'https://api.swimresults.de/meeting/v1/';

describe('MeetingService (management)', () => {
    let service: MeetingService;
    let http: HttpTestingController;

    const stored = {
        _id: '650c2e653df25edacb51bd3b', meet_id: 'BGF26', iteration: 3,
        date_start: '2026-05-01T08:00:00Z', date_end: '2026-05-02T18:00:00Z',
        organizer_id: '650c2e653df25edacb51bd30', state: MeetingStates.ANNOUNCED,
        series: {_id: '650c2e653df25edacb51bd31', name_full: 'Bergfest', added_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z'},
        location: {_id: '650c2e653df25edacb51bd32', city: 'Annaberg', added_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z'},
        added_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-02T00:00:00Z',
        approval: 'PENDING', created_by: 'user-1',
    } as unknown as Meeting;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                provideSwimResultsApi({apiUrls: {meeting_service: URL}}),
            ],
        });
        service = TestBed.inject(MeetingService);
        http = TestBed.inject(HttpTestingController);
    });

    afterEach(() => http.verify());

    it('lists manageable meetings', () => {
        service.getManageableMeetings().subscribe();
        const req = http.expectOne(URL + 'meeting/manage');
        expect(req.request.method).toBe('GET');
        req.flush([]);
    });

    // the meeting-service sets ids, timestamps and review fields; "" would fail to parse into a Go time.Time
    it('creates a meeting without server-set fields and with series/location by id only', () => {
        service.createMeeting(new MeetingImpl({...stored, approved_at: ''} as Meeting)).subscribe();
        const req = http.expectOne(URL + 'meeting');
        expect(req.request.method).toBe('POST');
        const body = req.request.body;
        expect(body.meet_id).toBe('BGF26');
        expect(body.series).toEqual({_id: '650c2e653df25edacb51bd31'});
        expect(body.location).toEqual({_id: '650c2e653df25edacb51bd32'});
        for (const field of ['_id', 'added_at', 'updated_at', 'approval', 'approval_note', 'approved_by', 'approved_at', 'created_by']) {
            expect(field in body).withContext(field).toBeFalse();
        }
        req.flush({});
    });

    it('omits an empty location and empty dates', () => {
        service.createMeeting({...stored, location: undefined, date_end: ''} as unknown as Meeting).subscribe();
        const body = http.expectOne(URL + 'meeting').request.body;
        expect('location' in body).toBeFalse();
        expect('date_end' in body).toBeFalse();
        expect(body.date_start).toBe('2026-05-01T08:00:00Z');
    });

    it('updates a meeting by its id', () => {
        service.updateMeeting(stored).subscribe();
        const req = http.expectOne(URL + 'meeting');
        expect(req.request.method).toBe('PUT');
        expect(req.request.body._id).toBe('650c2e653df25edacb51bd3b');
        expect('approval' in req.request.body).toBeFalse();
        req.flush({});
    });

    it('creates an iteration from a source meeting', () => {
        const request = {meet_id: 'BGF27', date_start: '2027-05-01T08:00:00Z', date_end: '2027-05-02T18:00:00Z'};
        service.createIteration(stored._id, request).subscribe();
        const req = http.expectOne(URL + 'meeting/iteration/650c2e653df25edacb51bd3b');
        expect(req.request.method).toBe('POST');
        expect(req.request.body).toEqual(request);
        req.flush({});
    });

    it('approves and deletes', () => {
        service.setApproval(stored._id, {approval: 'REJECTED', note: 'Datum fehlt'}).subscribe();
        const approval = http.expectOne(URL + 'meeting/approval/650c2e653df25edacb51bd3b');
        expect(approval.request.method).toBe('PUT');
        expect(approval.request.body).toEqual({approval: 'REJECTED', note: 'Datum fehlt'});
        approval.flush({});

        service.deleteMeeting(stored._id).subscribe();
        const del = http.expectOne(URL + 'meeting/650c2e653df25edacb51bd3b');
        expect(del.request.method).toBe('DELETE');
        del.flush(null);
    });

    it('creates a series with its location by id only', () => {
        TestBed.inject(MeetingSeriesService).createSeries({
            name_full: 'Bergfest', name_short: 'BGF', organizer_id: '',
            location: {_id: '650c2e653df25edacb51bd32', added_at: '', updated_at: ''},
        }).subscribe();
        const req = http.expectOne(URL + 'meeting_series');
        expect(req.request.method).toBe('POST');
        expect(req.request.body).toEqual({name_full: 'Bergfest', name_short: 'BGF', location: {_id: '650c2e653df25edacb51bd32'}});
        req.flush({});
    });
});
