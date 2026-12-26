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

describe('ImportFileService stream life', () => {
    let service: ImportFileService;
    let answers: {controller: ReadableStreamDefaultController<Uint8Array>, signal: AbortSignal}[];
    let connected: boolean[];
    let fetchSpy: jasmine.Spy;
    const settle = () => new Promise(resolve => setTimeout(resolve));
    const send = (i: number, text: string) => answers[i].controller.enqueue(new TextEncoder().encode(text));

    beforeEach(() => {
        answers = [];
        connected = [];
        // like the real fetch: aborting ends the body with an AbortError
        fetchSpy = spyOn(window, 'fetch').and.callFake(async (_url, init) => {
            const signal = init!.signal!;
            return new Response(new ReadableStream<Uint8Array>({
                start: controller => {
                    answers.push({controller, signal});
                    signal.addEventListener('abort', () => controller.error(new DOMException('aborted', 'AbortError')));
                },
            }));
        });
        TestBed.configureTestingModule({
            providers: [provideHttpClient(), provideHttpClientTesting(),
                provideSwimResultsApi({apiUrls: {import_service: 'https://api.swimresults.de/import/v1/'}})],
        });
        service = TestBed.inject(ImportFileService);
        service.connection$.subscribe(c => connected.push(c));
    });

    it('passes on progress and log, also if a line arrives in parts', async () => {
        const progress: (number | undefined)[] = [], log: string[] = [];
        service.progress$.subscribe(p => progress.push(p.progress));
        service.log$.subscribe(l => log.push(l.message));
        await service.openStream('a');
        send(0, 'data:{"type":"progress","pro');
        send(0, 'gress":10}\n\ndata:{"type":"log","message":"Los","level":"info"}\n\n');
        await settle();
        expect(progress).toEqual([10]);
        expect(log).toEqual(['Los']);
        answers[0].controller.close();
        await settle();
        expect(service.isStreamActive()).toBeFalse();
        expect(connected).toEqual([true, false]);
    });

    it('can be opened again after a refused start', async () => {
        fetchSpy.and.resolveTo(new Response('{"error":"not allowed"}', {status: 403}));
        await expectAsync(service.openStream('a')).toBeRejectedWith(jasmine.objectContaining({status: 403, message: 'not allowed'}));
        expect(service.isStreamActive()).toBeFalse();
        expect(service.getCurrentStreamId()).toBe('');
    });

    it('a closed stream does not close the next one', async () => {
        await service.openStream('a');
        service.closeStream();
        await service.openStream('b');
        await settle();
        expect(answers[0].signal.aborted).toBeTrue();
        expect(service.isStreamActive()).toBeTrue();
        expect(service.getCurrentStreamId()).toBe('b');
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
