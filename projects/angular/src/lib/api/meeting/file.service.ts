import {injectApiUrl} from "../../config";
import { Injectable, inject } from '@angular/core';
import {HttpClient, HttpEventType} from '@angular/common/http';
import {ApiService} from "../api.service";
import {BaseService} from "../base.service";
import {Observable, filter, map, tap} from "rxjs";
import {StorageFile} from "../../model/meeting/storage-file.model";

/** File types meeting-service accepts as uploads (`POST file/meet/{meet_id}/{id}/upload`), lower case. */
export const FILE_UPLOAD_EXTENSIONS: readonly string[] = [
    'pdf', 'txt', 'csv', 'doc', 'docx', 'odt', 'rtf', 'xls', 'xlsx', 'ods', 'ppt', 'pptx', 'odp',
    'dsv6', 'dsv7', 'dsv8', 'dsv8z', 'lef', 'lxf', 'zip', 'jpg', 'jpeg', 'png', 'webp', 'gif',
];

/** Largest upload meeting-service and the gateway accept (50 MB). */
export const FILE_UPLOAD_MAX_SIZE = 50 * 1024 * 1024;

/** Fields an organiser sets on a file record; the service sets id, meeting, downloads and the dates. */
export type StorageFileInput = Pick<StorageFile, 'name'> &
    Partial<Pick<StorageFile, 'path' | 'url' | 'extension' | 'in_file_list' | 'hidden' | 'existing' | 'ordering'>>;

@Injectable({
  providedIn: 'root'
})
export class FileService extends BaseService{
    private apiService = inject(ApiService);
    private http = inject(HttpClient);

    constructor() {
        super("FileService", injectApiUrl('meeting_service'));
    }

    public getFileListByMeeting(meeting: string): Observable<StorageFile[]> {
        return this.apiService.get(this.API_URL, "file/meeting/list/" + meeting);
    }

    public getFileByMeetingAndName(meeting: string, name: string): Observable<StorageFile> {
        return this.apiService.get(this.API_URL, "file/meeting/" + meeting + "/name/" + name);
    }

    // File management for a meeting's organisers (`file/meet/{meet_id}/...`, admins and managers of the meeting).
    // Unlike the reads above, errors are passed on as the original `HttpErrorResponse` (status and `error.message`),
    // so callers can tell "not allowed" (401/403), "too large" (413), "type not allowed" (415) and "uploads not
    // configured" (503) apart.

    private manageUrl(meeting: string, id?: string): string {
        const base = this.API_URL + 'file/meet/' + encodeURIComponent(meeting);
        return id === undefined ? base : base + '/' + encodeURIComponent(id);
    }

    /** All files of the meeting, also those not in the public file list, sorted by `ordering`. */
    public getFilesOfMeeting(meeting: string): Observable<StorageFile[]> {
        return this.http.get<StorageFile[] | null>(this.manageUrl(meeting)).pipe(map(list => list ?? []));
    }

    /** Creates a file record; attach a file afterwards with `uploadFileContent`. */
    public addFile(meeting: string, file: StorageFileInput): Observable<StorageFile> {
        return this.http.post<StorageFile>(this.manageUrl(meeting), file);
    }

    /** Replaces the editable fields (send all of them); meeting, downloads and creation time stay. */
    public updateFile(meeting: string, id: string, file: StorageFileInput): Observable<StorageFile> {
        return this.http.put<StorageFile>(this.manageUrl(meeting, id), file);
    }

    /** Deletes the record and its uploaded file. */
    public deleteFile(meeting: string, id: string): Observable<void> {
        return this.http.delete(this.manageUrl(meeting, id)).pipe(map(() => undefined));
    }

    /**
     * Uploads the file for an existing record and emits the updated record (new `path`, `extension`, `existing`,
     * no `url`). `onProgress` gets the sent share in percent (0 to 100).
     */
    public uploadFileContent(meeting: string, id: string, file: File | Blob, fileName?: string,
                             onProgress?: (percent: number) => void): Observable<StorageFile> {
        const form = new FormData();
        if (fileName !== undefined) {
            form.append('file', file, fileName);
        } else {
            form.append('file', file);
        }
        return this.http.post<StorageFile>(this.manageUrl(meeting, id) + '/upload', form, {
            reportProgress: true,
            observe: 'events',
        }).pipe(
            tap(event => {
                if (event.type === HttpEventType.UploadProgress && onProgress) {
                    onProgress(event.total ? Math.round(100 * event.loaded / event.total) : 0);
                }
            }),
            filter(event => event.type === HttpEventType.Response),
            map(event => (event as {body: StorageFile | null}).body as StorageFile),
        );
    }

    /** True if meeting-service accepts this file name's type as an upload. */
    public isUploadAllowed(fileName: string): boolean {
        const dot = fileName.lastIndexOf('.');
        return dot > 0 && FILE_UPLOAD_EXTENSIONS.includes(fileName.slice(dot + 1).toLowerCase());
    }

    public checkExistence(url: string): Promise<boolean> {
        return new Promise<boolean>((resolve) => {
            this.apiService.get(url, "").subscribe({
                next: data => {
                    console.log("data:")
                    console.log(data);
                    resolve(true)
                },
                error: err => {
                    console.log("data:");
                    console.log(err);
                    resolve(false)
                }
            })
        })

    }

    public getUrlFromMask(mask: string, event: number): string {
        if (!mask) return ""; // mask is absent in the API when not configured

        // Replace plain-number placeholder
        mask = mask.replaceAll("@@@", event.toString());

        // Handle zero-padded placeholder (#)
        const n = (mask.match(/#/g) || []).length;

        if (n > 0) {
            mask = mask.replace("#", "$");
            mask = mask.replaceAll("#", "");

            let s = "";
            for (let i = 0; i < n; i++) {
                s += "0";
            }
            s += event;

            mask = mask.replace("$", s.slice(-n));
        }

        if (mask.startsWith("http")) {
            return mask;
        }
        return "https://download.swimresults.de" + mask;
    }


    public getUrl(file: StorageFile): string {
        if (!file.existing) return "";
        let url = file.url ?? '';
        if (!file.url) url = "https://download.swimresults.de" + file.path;
        return url;
    }
}
