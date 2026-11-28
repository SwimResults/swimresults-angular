import {injectApiUrl} from "../../config";
import {Injectable, inject} from '@angular/core';
import {BaseService} from "../base.service";
import {Observable} from "rxjs";
import {ApiService} from "../api.service";
import {LiveMessageMode, LiveMessageRequest, LiveStatus} from "../../model/start/live-status.model";

/** Server-side live status of a meeting (start-service `live/meet/:meeting`). Wrap results in `LiveStatusImpl`. */
@Injectable({
    providedIn: 'root'
})
export class LiveService extends BaseService {
    private apiService = inject(ApiService);

    constructor() {
        super("LiveService", injectApiUrl('start_service'));
    }

    getLiveStatus(meeting: string): Observable<LiveStatus> {
        return this.apiService.get(this.API_URL, "live/meet/" + meeting);
    }

    /** sets the manual message (needs meeting permission); responds with the updated status */
    setMessage(meeting: string, text: string, mode: LiveMessageMode): Observable<LiveStatus> {
        const body: LiveMessageRequest = {text, mode};
        return this.apiService.put(this.API_URL, "live/meet/" + meeting + "/message", body);
    }

    /** clears the manual message (needs meeting permission) */
    clearMessage(meeting: string): Observable<void> {
        return this.apiService.delete(this.API_URL, "live/meet/" + meeting + "/message");
    }
}
