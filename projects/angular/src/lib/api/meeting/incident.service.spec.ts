import {TestBed} from '@angular/core/testing';
import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {provideSwimResultsApi} from '../../config';
import {Incident, IncidentImpl} from '../../model/meeting/incident.model';
import {IncidentService} from './incident.service';

describe('IncidentService', () => {
    let service: IncidentService;
    let http: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                provideSwimResultsApi({apiUrls: {meeting_service: 'https://api.swimresults.de/meeting/v1/'}}),
            ],
        });
        service = TestBed.inject(IncidentService);
        http = TestBed.inject(HttpTestingController);
    });

    // meeting-service sets added_at/updated_at; "" would fail to parse into a Go time.Time
    it('creates an incident without timestamps in the body', () => {
        const incident = new IncidentImpl({type: 'EVENT', start: '2026-05-01T10:00:00.000Z', end: '2026-05-01T10:15:00.000Z', meeting: 'IESC26'} as Incident);
        service.addIncident(incident).subscribe();
        const req = http.expectOne('https://api.swimresults.de/meeting/v1/incident');
        expect(req.request.method).toBe('POST');
        expect(req.request.body.meeting).toBe('IESC26');
        expect('added_at' in req.request.body).toBeFalse();
        expect('updated_at' in req.request.body).toBeFalse();
        req.flush({});
        http.verify();
    });
});
