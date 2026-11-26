import {Injectable} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {injectApiUrl, provideSwimResultsApi} from './config';

@Injectable({providedIn: 'root'})
class UsesMeetingUrl {
    url = injectApiUrl('meeting_service');
}

@Injectable({providedIn: 'root'})
class UsesUserUrl {
    url = injectApiUrl('user_service');
}

describe('provideSwimResultsApi / injectApiUrl', () => {
    it('returns the configured base URL', () => {
        TestBed.configureTestingModule({
            providers: [provideSwimResultsApi({apiUrls: {meeting_service: 'https://api.swimresults.de/meeting/v1/'}})],
        });
        expect(TestBed.inject(UsesMeetingUrl).url).toBe('https://api.swimresults.de/meeting/v1/');
    });

    it('warns and returns "" for a service without URL', () => {
        spyOn(console, 'warn');
        TestBed.configureTestingModule({providers: [provideSwimResultsApi({apiUrls: {}})]});
        expect(TestBed.inject(UsesUserUrl).url).toBe('');
        expect(console.warn).toHaveBeenCalled();
    });

    it('fails clearly when not configured', () => {
        TestBed.configureTestingModule({});
        expect(() => TestBed.inject(UsesMeetingUrl)).toThrowError(/provideSwimResultsApi/);
    });
});
