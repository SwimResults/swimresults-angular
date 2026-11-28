import {TestBed} from '@angular/core/testing';
import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {provideSwimResultsApi} from '../../config';
import {LiveService} from './live.service';

describe('LiveService', () => {
    let service: LiveService;
    let http: HttpTestingController;
    const base = 'https://api.swimresults.de/start/v1/';

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                provideSwimResultsApi({apiUrls: {start_service: base}}),
            ],
        });
        service = TestBed.inject(LiveService);
        http = TestBed.inject(HttpTestingController);
    });

    afterEach(() => http.verify());

    it('gets the live status', () => {
        let type = '';
        service.getLiveStatus('IESC26').subscribe(s => type = s.type);
        const req = http.expectOne(base + 'live/meet/IESC26');
        expect(req.request.method).toBe('GET');
        req.flush({type: 'BREAK'});
        expect(type).toBe('BREAK');
    });

    it('sets the message', () => {
        service.setMessage('IESC26', 'Siegerehrung', 'REPLACE').subscribe();
        const req = http.expectOne(base + 'live/meet/IESC26/message');
        expect(req.request.method).toBe('PUT');
        expect(req.request.body).toEqual({text: 'Siegerehrung', mode: 'REPLACE'});
        req.flush({});
    });

    it('clears the message', () => {
        service.clearMessage('IESC26').subscribe();
        const req = http.expectOne(base + 'live/meet/IESC26/message');
        expect(req.request.method).toBe('DELETE');
        req.flush(null, {status: 204, statusText: 'No Content'});
    });
});
