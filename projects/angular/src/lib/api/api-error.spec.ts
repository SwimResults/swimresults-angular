import {TestBed} from '@angular/core/testing';
import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {provideSwimResultsApi} from '../config';
import {ApiError} from './api-error';
import {HeatService} from './start/heat.service';

describe('ApiError', () => {
    const url = 'https://api.swimresults.de/start/v1/';

    function failWith(answer: (req: ReturnType<HttpTestingController['expectOne']>) => void): ApiError {
        TestBed.configureTestingModule({
            providers: [provideHttpClient(), provideHttpClientTesting(), provideSwimResultsApi({apiUrls: {start_service: url}})],
        });
        let error: unknown;
        TestBed.inject(HeatService).updateHeatTime('1', 'start_at', 'x').subscribe({error: e => error = e});
        answer(TestBed.inject(HttpTestingController).expectOne(url + 'heat/1/time'));
        expect(error).toBeInstanceOf(ApiError);
        return error as ApiError;
    }

    it('has the status and the message of the service', () => {
        const error = failWith(req => req.flush({message: 'no entry with given id found'}, {status: 404, statusText: 'Not Found'}));
        expect(error.status).toBe(404);
        expect(error.message).toBe('no entry with given id found');
    });

    it('knows the other forms of messages', () => {
        expect(new ApiError(403, {error: 'admin role required'}).message).toBe('admin role required');
        expect(new ApiError(401, 'missing authorization header').message).toBe('missing authorization header');
    });

    it('has no message without one from the service, so apps can show their own text', () => {
        const offline = failWith(req => req.error(new ProgressEvent('error')));
        expect(offline.status).toBe(0);
        expect(offline.message).toBeUndefined();
        expect(new ApiError(502, '<html>Bad Gateway</html>').message).toBeUndefined();
        expect(new ApiError(500, null).message).toBeUndefined();
    });
});
