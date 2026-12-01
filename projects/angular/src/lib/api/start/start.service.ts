import {injectApiUrl} from "../../config";
import { Injectable, inject } from '@angular/core';
import {BaseService} from "../base.service";
import {Observable} from "rxjs";
import {Start} from "../../model/start/start.model";
import {ApiService} from "../api.service";
import {StartId} from "../../model/start/start-id.model";
import {StartResults} from "../../model/start/start-results.model";
import {StartStatsResponse} from "../../model/start/start-stats.model";
import {HeatLineupEntry} from "../../model/start/heat-lineup.model";

@Injectable({
  providedIn: 'root'
})
export class StartService extends BaseService {
  private apiService = inject(ApiService);


  constructor() {
    super("StartService", injectApiUrl('start_service'));
  }

  getStartsByMeeting(id: string): Observable<Start[]> {
    return this.apiService.get(this.API_URL, "start/meet/" + id);
  }

  getStartsAmountByMeeting(meeting: string): Observable<number> {
      return this.apiService.getText(this.API_URL, "start/meet/" + meeting + "/amount");
  }

  getStartsByAthlete(id: string): Observable<Start[]> {
    return this.apiService.get(this.API_URL, "start/athlete/" + id);
  }

  getStartsByMeetingAndAthlete(meeting: string, athlete: string): Observable<Start[]> {
    return this.apiService.get(this.API_URL, "start/meet/" + meeting + "/athlete/" + athlete);
  }

  getStartsByMeetingAndEvent(meeting: string, event: number): Observable<Start[]> {
    return this.apiService.get(this.API_URL, "start/meet/" + meeting + "/event/" + event);
  }

  getStartsByStartIdWithoutLane(startId: StartId): Observable<Start[]> {
    return this.getStartsByMeetingAndEventAndHeat(startId.meeting, startId.event, startId.heat);
  }

  getStartsByMeetingAndEventAndHeat(meeting: string, event: number, heat: number): Observable<Start[]> {
    return this.apiService.get(this.API_URL, "start/meet/" + meeting + "/event/" + event + "/heat/" + heat);
  }

  getStartByStartId(startId: StartId): Observable<Start> {
    return this.getStartByMeetingAndEventAndHeatAndLane(startId.meeting, startId.event, startId.heat, startId.lane ? startId.lane : 0);
  }

  getStartByMeetingAndEventAndHeatAndLane(meeting: string, event: number, heat: number, lane: number): Observable<Start> {
    return this.apiService.get(this.API_URL, "start/meet/" + meeting + "/event/" + event + "/heat/" + heat + "/lane/" + lane);
  }

  getCurrentStarts(meeting: string): Observable<Start[]> {
    return this.apiService.get(this.API_URL, "start/meet/" + meeting + "/current");
  }

  getStartById(id: string): Observable<Start> {
    return this.apiService.get(this.API_URL, "start/" + id);
  }

    getStartsByMeetingAndEventAsResults(meeting: string, event: number): Observable<StartResults[]> {
        return this.apiService.get(this.API_URL, "start/meet/" + meeting + "/event/" + event + "/results");
    }

    getStartStatsByMeeting(meeting: string): Observable<StartStatsResponse> {
        return this.apiService.get(this.API_URL, "start/meet/" + meeting + "/stats");
    }

    /**
     * Sets the complete line-up of a heat (meeting permission): matched starts get the new lane and style, missing
     * ones are created, the others deleted. Errors: 400 invalid line-up, 409 a start to delete has results.
     * Emits the heat's starts afterwards.
     */
    setHeatLineup(meeting: string, event: number, heat: number, starts: HeatLineupEntry[]): Observable<Start[]> {
        return this.apiService.put(this.API_URL, "start/meet/" + meeting + "/event/" + event + "/heat/" + heat + "/lineup", {starts});
    }
}
