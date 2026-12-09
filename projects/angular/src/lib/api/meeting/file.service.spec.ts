import {TestBed} from '@angular/core/testing';
import {HttpErrorResponse, provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {provideSwimResultsApi} from '../../config';
import {FileService} from './file.service';
import {StorageFile} from '../../model/meeting/storage-file.model';

describe('FileService (management)', () => {
    let service: FileService;
    let http: HttpTestingController;
    const base = 'https://api.swimresults.de/meeting/v1/';
    const url = base + 'file/meet/IMS25';
    const id = '6b18f0963d58765003542369';

    const record = (fields: Partial<StorageFile> = {}): StorageFile => ({
        _id: id, meeting: 'IMS25', name: 'RESULTS_LIST', in_file_list: true,
        added_at: '2026-12-09T06:09:26.451Z', updated_at: '2026-12-09T06:09:26.451Z', ...fields,
    });

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                provideSwimResultsApi({apiUrls: {meeting_service: base}}),
            ],
        });
        service = TestBed.inject(FileService);
        http = TestBed.inject(HttpTestingController);
    });

    afterEach(() => http.verify());

    it('lists all files of a meeting, null as empty', () => {
        let count = -1;
        service.getFilesOfMeeting('IMS25').subscribe(list => count = list.length);
        const req = http.expectOne(url);
        expect(req.request.method).toBe('GET');
        req.flush(null);
        expect(count).toBe(0);
    });

    it('creates, updates and deletes records', () => {
        service.addFile('IMS25', {name: 'Hallenplan', in_file_list: true}).subscribe();
        const add = http.expectOne(url);
        expect(add.request.method).toBe('POST');
        expect(add.request.body).toEqual({name: 'Hallenplan', in_file_list: true});
        add.flush(record({name: 'Hallenplan'}));

        service.updateFile('IMS25', id, {name: 'Hallenplan', ordering: 3}).subscribe();
        const put = http.expectOne(url + '/' + id);
        expect(put.request.method).toBe('PUT');
        put.flush(record({ordering: 3}));

        let deleted = false;
        service.deleteFile('IMS25', id).subscribe(() => deleted = true);
        const del = http.expectOne(url + '/' + id);
        expect(del.request.method).toBe('DELETE');
        del.flush(null, {status: 204, statusText: 'No Content'});
        expect(deleted).toBeTrue();
    });

    it('uploads as multipart and emits the updated record', () => {
        let got: StorageFile | null = null;
        service.uploadFileContent('IMS25', id, new Blob(['%PDF']), 'Protokoll.pdf').subscribe(f => got = f);
        const req = http.expectOne(url + '/' + id + '/upload');
        expect(req.request.method).toBe('POST');
        const form = req.request.body as FormData;
        expect((form.get('file') as File).name).toBe('Protokoll.pdf');
        req.flush(record({path: '/IMS25/uploads/' + id + '/Protokoll.pdf', existing: true}));
        expect(got!.path).toBe('/IMS25/uploads/' + id + '/Protokoll.pdf');
    });

    it('passes upload errors on with their status', () => {
        let status = 0;
        service.uploadFileContent('IMS25', id, new Blob(['<?php']), 'a.php').subscribe({
            error: (e: HttpErrorResponse) => status = e.status,
        });
        http.expectOne(url + '/' + id + '/upload')
            .flush({message: 'file type not allowed'}, {status: 415, statusText: 'Unsupported Media Type'});
        expect(status).toBe(415);
    });

    it('knows the allowed upload types', () => {
        expect(service.isUploadAllowed('Protokoll.PDF')).toBeTrue();
        expect(service.isUploadAllowed('meet.lef')).toBeTrue();
        expect(service.isUploadAllowed('a.php')).toBeFalse();
        expect(service.isUploadAllowed('a.html')).toBeFalse();
        expect(service.isUploadAllowed('noext')).toBeFalse();
    });
});
