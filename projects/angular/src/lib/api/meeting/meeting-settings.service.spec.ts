import {TestBed} from '@angular/core/testing';
import {HttpErrorResponse, provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {provideSwimResultsApi} from '../../config';
import {MeetingSettingsService} from './meeting-settings.service';
import {MeetingSettings, MeetingSettingsConflict} from '../../model/meeting/meeting-settings.model';

describe('MeetingSettingsService', () => {
    let service: MeetingSettingsService;
    let http: HttpTestingController;
    const base = 'https://api.swimresults.de/meeting/v1/';
    const url = base + 'meeting/meet/IESC26/settings';

    const doc = (version: number, data: object = {rules: []}): MeetingSettings<object> => ({
        _id: '6b0f1a4e9ba39f81c5bea4ad', meeting: 'IESC26', kind: 'lineup-rules', version, data,
        updated_at: '2026-12-01T19:04:46.476Z', updated_by: 'user-1',
    });

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                provideSwimResultsApi({apiUrls: {meeting_service: base}}),
            ],
        });
        service = TestBed.inject(MeetingSettingsService);
        http = TestBed.inject(HttpTestingController);
    });

    afterEach(() => http.verify());

    it('lists the settings without data', () => {
        let kinds: string[] = [];
        service.list('IESC26').subscribe(list => kinds = list.map(i => i.kind));
        const req = http.expectOne(url);
        expect(req.request.method).toBe('GET');
        req.flush([{kind: 'display', version: 2, updated_at: '2026-12-01T19:04:46.476Z', updated_by: 'u'}]);
        expect(kinds).toEqual(['display']);
    });

    it('treats a null list as empty', () => {
        let count = -1;
        service.list('IESC26').subscribe(list => count = list.length);
        http.expectOne(url).flush(null);
        expect(count).toBe(0);
    });

    it('gets a document', () => {
        let got: MeetingSettings<object> | null = null;
        service.get<object>('IESC26', 'lineup-rules').subscribe(s => got = s);
        http.expectOne(url + '/lineup-rules').flush(doc(3));
        expect(got!.version).toBe(3);
    });

    it('gets null when there is no document', () => {
        let got: unknown = 'unset';
        service.get('IESC26', 'display').subscribe(s => got = s);
        http.expectOne(url + '/display').flush({message: 'none'}, {status: 404, statusText: 'Not Found'});
        expect(got).toBeNull();
    });

    it('passes other errors on with their status', () => {
        let status = -1;
        service.get('IESC26', 'display').subscribe({error: (e: HttpErrorResponse) => status = e.status});
        http.expectOne(url + '/display').flush({error: 'insufficient permissions'}, {status: 403, statusText: 'Forbidden'});
        expect(status).toBe(403);
    });

    it('puts version and data', () => {
        let version = 0;
        service.put('IESC26', 'lineup-rules', 0, {rules: [1]}).subscribe(s => version = s.version);
        const req = http.expectOne(url + '/lineup-rules');
        expect(req.request.method).toBe('PUT');
        expect(req.request.body).toEqual({version: 0, data: {rules: [1]}});
        req.flush(doc(1, {rules: [1]}));
        expect(version).toBe(1);
    });

    it('fails with a conflict carrying the server document', () => {
        let error: unknown;
        service.put('IESC26', 'lineup-rules', 1, {rules: []}).subscribe({error: e => error = e});
        http.expectOne(url + '/lineup-rules')
            .flush({message: 'changed', current: doc(2)}, {status: 409, statusText: 'Conflict'});
        expect(error instanceof MeetingSettingsConflict).toBeTrue();
        expect((error as MeetingSettingsConflict).current.version).toBe(2);
        expect((error as MeetingSettingsConflict).message).toBe('changed');
    });

    it('passes a put error without a document on as HttpErrorResponse', () => {
        let error: unknown;
        service.put('IESC26', 'display', 0, {}).subscribe({error: e => error = e});
        http.expectOne(url + '/display').flush({message: 'too large'}, {status: 413, statusText: 'Payload Too Large'});
        expect(error instanceof HttpErrorResponse).toBeTrue();
        expect((error as HttpErrorResponse).status).toBe(413);
    });

    it('deletes, and reports false when there was nothing', () => {
        const results: boolean[] = [];
        service.delete('IESC26', 'display').subscribe(r => results.push(r));
        const req = http.expectOne(url + '/display');
        expect(req.request.method).toBe('DELETE');
        req.flush(null, {status: 204, statusText: 'No Content'});
        service.delete('IESC26', 'display').subscribe(r => results.push(r));
        http.expectOne(url + '/display').flush({message: 'none'}, {status: 404, statusText: 'Not Found'});
        expect(results).toEqual([true, false]);
    });

    it('encodes path segments', () => {
        service.list('A B').subscribe();
        http.expectOne(base + 'meeting/meet/A%20B/settings').flush([]);
    });
});
