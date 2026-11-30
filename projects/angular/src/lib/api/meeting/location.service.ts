import {injectApiUrl} from "../../config";
import {inject, Injectable} from '@angular/core';
import {Observable} from "rxjs";
import {ApiService} from "../api.service";
import {BaseService} from "../base.service";
import {Location} from "../../model/meeting/location.model";

@Injectable({
  providedIn: 'root'
})
export class LocationService extends BaseService {
    private apiService = inject(ApiService);

    constructor() {
        super("LocationService", injectApiUrl('meeting_service'));
    }

    public getLocations(): Observable<Location[]> {
        return this.apiService.get(this.API_URL, "location");
    }

    public getLocationById(id: string): Observable<Location> {
        return this.apiService.get(this.API_URL, "location/" + id);
    }

    /** Creates a location (manager or admin). */
    public createLocation(location: Omit<Location, '_id' | 'added_at' | 'updated_at'>): Observable<Location> {
        const body: Record<string, unknown> = {...location};
        delete body['_id'];
        delete body['added_at'];
        delete body['updated_at'];
        return this.apiService.post(this.API_URL, "location", body);
    }
}
