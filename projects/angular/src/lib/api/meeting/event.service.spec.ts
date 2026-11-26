import {TestBed} from '@angular/core/testing';
import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {provideSwimResultsApi} from '../../config';
import {EventService} from './event.service';

describe('EventService', () => {
    let service: EventService;
    let http: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                provideSwimResultsApi({apiUrls: {meeting_service: 'https://api-dev.swimresults.de/meeting/v1/'}}),
            ],
        });
        service = TestBed.inject(EventService);
        http = TestBed.inject(HttpTestingController);
    });

    afterEach(() => http.verify());

    it('loads the events of a meeting from the configured base URL', () => {
        let count = -1;
        service.getEventsByMeeting('IESC19').subscribe(events => (count = events.length));
        const req = http.expectOne('https://api-dev.swimresults.de/meeting/v1/event/meet/IESC19');
        expect(req.request.method).toBe('GET');
        req.flush([{_id: '65090ef59c01934b665a9bd3', number: 1, style: {_id: 'x'}, final: {}, part: {}, added_at: '', updated_at: ''}]);
        expect(count).toBe(1);
    });

    it('deletes an event (Manager)', () => {
        service.deleteEvent('65090ef59c01934b665a9bd3').subscribe();
        const req = http.expectOne('https://api-dev.swimresults.de/meeting/v1/event/65090ef59c01934b665a9bd3');
        expect(req.request.method).toBe('DELETE');
        req.flush(null);
    });
});
