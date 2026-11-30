import {injectApiUrl} from "../../config";
import { Injectable, inject } from '@angular/core';
import {ApiService} from "../api.service";
import {Observable, shareReplay} from "rxjs";
import {Meeting, MeetingApprovalRequest, MeetingIterationRequest} from "../../model/meeting/meeting.model";
import {BaseService} from "../base.service";
import {Incident} from "../../model/meeting/incident.model";

@Injectable({
  providedIn: 'root'
})
export class MeetingService extends BaseService {
  private apiService = inject(ApiService);


  private meetingCache: Map<string, Observable<Meeting>> = new Map<string, Observable<Meeting>>();

  constructor() {
    super("MeetingService", injectApiUrl('meeting_service'));
  }

  public getMeetings(): Observable<Meeting[]> {
    return this.apiService.get(this.API_URL, "meeting");
  }

  public getMeetingByMeetId(id: string): Observable<Meeting> {
    return this.apiService.get(this.API_URL, "meeting/meet/" + id);
  }

  public getCachedMeetingByMeetId(id: string): Observable<Meeting> {
    let meeting: Observable<Meeting> | undefined = this.meetingCache.get(id);
    if (meeting) {
      this.log("load meeting " + id + " from cache", "info");
      return meeting;
    } else {
      meeting = this.getMeetingByMeetId(id).pipe(shareReplay(1));
      this.meetingCache.set(id, meeting);
      return meeting;
    }
  }

  public getMeetingById(id: string): Observable<Meeting> {
    return this.apiService.get(this.API_URL, "meeting/" + id);
  }

  /** Meetings the caller may manage, in any approval state (admins: all). Needs the manager or admin role. */
  public getManageableMeetings(): Observable<Meeting[]> {
    return this.apiService.get(this.API_URL, "meeting/manage");
  }

  /**
   * Creates a meeting for review (PENDING) and gives the creator access to it. Refresh the token afterwards: only
   * then does its `events` claim contain the new meet_id. Needs a user token with the manager or admin role.
   */
  public createMeeting(meeting: Meeting): Observable<Meeting> {
    return this.apiService.post(this.API_URL, "meeting", meetingBody(meeting, true));
  }

  /** Creates the next iteration of the source meeting's series from a copy of the source (meeting data only). */
  public createIteration(sourceId: string, request: MeetingIterationRequest): Observable<Meeting> {
    return this.apiService.post(this.API_URL, "meeting/iteration/" + sourceId, request);
  }

  /** Updates a meeting. meet_id and the review fields can't change; a rejected meeting goes back to PENDING. */
  public updateMeeting(meeting: Meeting): Observable<Meeting> {
    return this.apiService.put(this.API_URL, "meeting", meetingBody(meeting, false));
  }

  /** Approves or rejects a meeting (admins only). */
  public setApproval(id: string, request: MeetingApprovalRequest): Observable<Meeting> {
    return this.apiService.put(this.API_URL, "meeting/approval/" + id, request);
  }

  /** Deletes a meeting. Managers may delete their own meetings only while they are pending or rejected. */
  public deleteMeeting(id: string): Observable<void> {
    return this.apiService.delete(this.API_URL, "meeting/" + id);
  }

  public getIncidentsByMeeting(meeting: string): Observable<Incident[]> {
      return this.apiService.get(this.API_URL, "incident/meet/" + meeting);
  }
}

/** Fields the meeting-service sets itself; ignored or kept from the stored meeting when sent. */
const SERVER_FIELDS = ['added_at', 'updated_at', 'approval', 'approval_note', 'approved_by', 'approved_at', 'created_by'] as const;

/**
 * Request body for create/update: series and location only by `_id` (the service reads nothing else of them),
 * no server-set fields, and no "" dates (they don't parse into a Go time.Time).
 */
export function meetingBody(meeting: Meeting, create: boolean): Partial<Meeting> {
  const body: Record<string, unknown> = {...meeting};
  for (const field of SERVER_FIELDS) delete body[field];
  if (create) delete body['_id'];
  for (const field of ['date_start', 'date_end']) {
    if (!body[field]) delete body[field];
  }
  body['series'] = meeting.series?._id ? {_id: meeting.series._id} : undefined;
  body['location'] = meeting.location?._id ? {_id: meeting.location._id} : undefined;
  for (const key of Object.keys(body)) {
    if (body[key] === undefined) delete body[key];
  }
  return body as Partial<Meeting>;
}
