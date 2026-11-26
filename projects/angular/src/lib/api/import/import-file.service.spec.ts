import {TestBed} from '@angular/core/testing';
import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {provideSwimResultsApi} from '../../config';
import {ImportFileService} from './import-file.service';

describe('ImportFileService stream', () => {
    function setup(authHeader?: () => string | null): ImportFileService {
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                provideSwimResultsApi({apiUrls: {import_service: 'https://api.swimresults.de/import/v1/'}, authHeader}),
            ],
        });
        return TestBed.inject(ImportFileService);
    }

    function calledHeaders(): Record<string, string> {
        const init = (window.fetch as jasmine.Spy).calls.mostRecent().args[1] as RequestInit;
        return init.headers as Record<string, string>;
    }

    beforeEach(() => spyOn(window, 'fetch').and.returnValue(Promise.reject(new Error('offline in test'))));

    it('opens the SSE stream with the configured Authorization header', async () => {
        const service = setup(() => 'Bearer test-token');
        await service.openStream('session-1').catch(() => undefined);
        expect((window.fetch as jasmine.Spy).calls.mostRecent().args[0]).toBe('https://api.swimresults.de/import/v1/stream/session-1');
        expect(calledHeaders()['Authorization']).toBe('Bearer test-token');
        expect(calledHeaders()['Accept']).toBe('text/event-stream');
    });

    it('omits the Authorization header without a token', async () => {
        const service = setup(() => null);
        await service.openStream('session-2').catch(() => undefined);
        expect(calledHeaders()['Authorization']).toBeUndefined();
    });
});

describe('ImportFileService import', () => {
    let service: ImportFileService;
    let http: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                provideSwimResultsApi({apiUrls: {import_service: 'https://api.swimresults.de/import/v1/'}}),
            ],
        });
        service = TestBed.inject(ImportFileService);
        http = TestBed.inject(HttpTestingController);
    });

    // the WebApplication sends neither session_id nor features
    const request = {url: 'https://x/l.pdf', text: '', file_extension: 'PDF', file_type: 'START_LIST', exclude_events: [], include_events: [3], meeting: 'IESC19'};

    it('posts a JSON import without session_id/features', () => {
        service.importFile({...request}).subscribe();
        const req = http.expectOne('https://api.swimresults.de/import/v1/file');
        expect(req.request.method).toBe('POST');
        expect(req.request.body.meeting).toBe('IESC19');
        expect(req.request.body.include_events).toEqual([3]);
        req.flush({});
        http.verify();
    });

    it('posts a multipart import without features', () => {
        service.importFile({...request}, new File(['x'], 'l.dsv')).subscribe();
        const req = http.expectOne('https://api.swimresults.de/import/v1/file');
        const form = req.request.body as FormData;
        expect(form.get('meeting')).toBe('IESC19');
        expect(form.getAll('include_events')).toEqual(['3']);
        expect(form.getAll('features')).toEqual([]);
        req.flush({});
        http.verify();
    });
});
