import {TestBed} from '@angular/core/testing';
import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {provideSwimResultsApi} from '../../config';
import {StartService} from './start.service';

describe('StartService', () => {
    let service: StartService;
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
        service = TestBed.inject(StartService);
        http = TestBed.inject(HttpTestingController);
    });

    afterEach(() => http.verify());

    it('sets a heat line-up', () => {
        let count = -1;
        service.setHeatLineup('IESC26', 40, 2, [{lane: 3, athlete_name: 'Anna', style: 'BACKSTROKE'}])
            .subscribe(starts => count = starts.length);
        const req = http.expectOne(base + 'start/meet/IESC26/event/40/heat/2/lineup');
        expect(req.request.method).toBe('PUT');
        expect(req.request.body).toEqual({starts: [{lane: 3, athlete_name: 'Anna', style: 'BACKSTROKE'}]});
        req.flush([{}, {}]);
        expect(count).toBe(2);
    });
});
