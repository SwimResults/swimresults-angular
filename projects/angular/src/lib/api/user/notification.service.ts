import {injectApiUrl} from "../../config";
import { Injectable, inject } from '@angular/core';
import {BaseService} from "../base.service";
import {ApiService} from "../api.service";
import {Observable} from "rxjs";
import {MeetingNotification, NotificationResponse} from "../../model/user/notification.model";

@Injectable({
  providedIn: 'root'
})
export class NotificationService extends BaseService {
    private apiService = inject(ApiService);


    constructor() {
        super("NotificationService", injectApiUrl('user_service'));
    }

    public sendNotificationsForMeeting(meeting: string, notification: MeetingNotification): Observable<NotificationResponse> {
        return this.apiService.post(this.API_URL, "notification/meet/" + meeting, notification);
    }
}
