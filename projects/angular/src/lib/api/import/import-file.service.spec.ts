import {TestBed} from '@angular/core/testing';
import {provideHttpClient} from '@angular/common/http';
import {provideHttpClientTesting} from '@angular/common/http/testing';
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
