import {injectApiUrl} from "../../config";
import {inject, Injectable} from '@angular/core';
import {Observable} from "rxjs";
import {ApiService} from "../api.service";
import {BaseService} from "../base.service";
import {MeetingSeries} from "../../model/meeting/meeting-series.model";

@Injectable({
  providedIn: 'root'
})
export class MeetingSeriesService extends BaseService {
    private apiService = inject(ApiService);

    constructor() {
        super("MeetingSeriesService", injectApiUrl('meeting_service'));
    }

    public getSeries(): Observable<MeetingSeries[]> {
        return this.apiService.get(this.API_URL, "meeting_series");
    }

    public getSeriesById(id: string): Observable<MeetingSeries> {
        return this.apiService.get(this.API_URL, "meeting_series/" + id);
    }

    /** Creates a series (manager or admin). Editing and deleting a series is for admins only. */
    public createSeries(series: Omit<MeetingSeries, '_id' | 'added_at' | 'updated_at'>): Observable<MeetingSeries> {
        const body: Record<string, unknown> = {...series};
        delete body['_id'];
        delete body['added_at'];
        delete body['updated_at'];
        body['location'] = series.location?._id ? {_id: series.location._id} : undefined;
        if (!body['location']) delete body['location'];
        if (!body['organizer_id']) delete body['organizer_id'];
        return this.apiService.post(this.API_URL, "meeting_series", body);
    }
}
