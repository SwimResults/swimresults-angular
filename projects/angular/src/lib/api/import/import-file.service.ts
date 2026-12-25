import {injectApiUrl} from "../../config";
import { Injectable, inject } from '@angular/core';
import {BaseService} from "../base.service";
import {Observable, Subject} from "rxjs";
import {ApiService} from "../api.service";
import {ApiError} from "../api-error";
import {SWIMRESULTS_API_CONFIG} from "../../config";

export interface ImportFileRequest {
    url: string,
    text: string,
    file_extension: string,
    file_type: string,
    exclude_events: number[],
    include_events: number[],
    meeting: string,
    /** set by the service from the active progress stream */
    session_id?: string,
    /** Lenex only: what to import (event, age_group, heat, start, result, disqualification); all if absent */
    features?: string[]
}

export interface ProgressEvent {
    type?: string;
    progress?: number;  // 0-100 from Go server
    message?: string;
    current?: number;   // for alternative format
    total?: number;     // for alternative format
    percentage?: number; // for alternative format
}

export interface LogEvent {
    message: string;
    level: string;
    timestamp: string;
}

function parseBody(text: string): unknown {
    try {
        return JSON.parse(text);
    } catch {
        return text;
    }
}

@Injectable({
    providedIn: 'root'
})
export class ImportFileService extends BaseService {
    private apiService = inject(ApiService);
    private config = inject(SWIMRESULTS_API_CONFIG);
    private streamActive = false;
    private abortController: AbortController | null = null;
    private currentStreamId: string = '';

    // Subjects for streaming data
    private progressSubject = new Subject<ProgressEvent>();
    private logSubject = new Subject<LogEvent>();
    private connectionSubject = new Subject<boolean>();

    // Public observables
    public progress$ = this.progressSubject.asObservable();
    public log$ = this.logSubject.asObservable();
    public connection$ = this.connectionSubject.asObservable();

    constructor() {
        super(injectApiUrl('import_service'))
    }

    /**
     * Get the authorization header for SSE connection
     */
    private getAuthHeader(): string | null {
        return this.config.authHeader?.() ?? null;
    }

    public importFile(data: ImportFileRequest, file?: File | null): Observable<any> {
        // Automatically set the stream_id from the active stream
        data.session_id = this.currentStreamId;
        
        // If file is provided, use multipart/form-data
        if (file) {
            const formData = new FormData();
            formData.append('file', file);
            formData.append('file_extension', data.file_extension);
            formData.append('file_type', data.file_type);
            formData.append('meeting', data.meeting);
            formData.append('session_id', data.session_id ?? '');
            
            // Add arrays
            data.exclude_events.forEach(event => formData.append('exclude_events', event.toString()));
            data.include_events.forEach(event => formData.append('include_events', event.toString()));
            (data.features ?? []).forEach(feature => formData.append('features', feature));
            
            // Add optional text field if present
            if (data.text) {
                formData.append('text', data.text);
            }
            
            return this.apiService.post(this.API_URL, "file", formData);
        }
        
        // Otherwise use JSON (existing behavior)
        return this.apiService.post(this.API_URL, "file", data);
    }

    public readToPdfBeforeImport(data: ImportFileRequest): Observable<ImportFileRequest> {
        // Automatically set the stream_id from the active stream
        data.session_id = this.currentStreamId;
        return this.apiService.post(this.API_URL, "pdf_to_text", data)
    }

    /**
     * Generate a unique session ID for the stream
     */
    public generateStreamId(): string {
        return crypto.randomUUID();
    }

    /**
     * Open SSE connection to the stream endpoint. Fails with an `ApiError` if the service refuses it.
     */
    public async openStream(sessionId: string): Promise<void> {
        if (this.streamActive) {
            console.warn('Stream already active');
            return;
        }

        const streamUrl = `${this.API_URL}stream/${sessionId}`;
        const authHeader = this.getAuthHeader();

        const abortController = new AbortController();
        this.abortController = abortController;
        this.currentStreamId = sessionId;
        this.streamActive = true;

        try {
            const response = await fetch(streamUrl, {
                method: 'GET',
                headers: {
                    'Accept': 'text/event-stream',
                    ...(authHeader ? { 'Authorization': authHeader } : {})
                },
                signal: abortController.signal
            });

            if (!response.ok) {
                throw new ApiError(response.status, await response.text().then(parseBody, () => undefined));
            }

            this.connectionSubject.next(true);

            // Start reading the stream in the background (don't await)
            this.readStream(response, abortController);
        } catch (error) {
            // otherwise the service would stay "active" and refuse the next stream
            this.closeStreamOf(abortController);
            throw error;
        }
    }

    /**
     * Read SSE stream in the background
     */
    private async readStream(response: Response, abortController: AbortController): Promise<void> {
        try {
            const reader = response.body?.getReader();
            const decoder = new TextDecoder();

            if (!reader) {
                throw new Error('No response body reader available');
            }

            // Buffer for incomplete lines
            let buffer = '';

            while (this.abortController === abortController) {
                const { done, value } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');

                // Keep the last incomplete line in buffer
                buffer = lines.pop() || '';

                for (const line of lines) {
                    this.handleLine(line.trim());
                }
            }
        } catch (error: any) {
            if (error.name !== 'AbortError') {
                console.error('SSE connection error:', error);
            }
        }

        this.closeStreamOf(abortController);
    }

    private handleLine(line: string): void {
        if (!line.startsWith('data:')) return;

        const dataStr = line.substring(5).trim();
        try {
            const data = JSON.parse(dataStr);

            // Handle both nested and flat data structures
            if (data.type === 'progress') {
                this.progressSubject.next((data.data || data) as ProgressEvent);
            } else if (data.type === 'log') {
                this.logSubject.next((data.data || data) as LogEvent);
            }
        } catch (error) {
            console.error('Error parsing SSE message:', error, dataStr);
        }
    }

    /** Closes the stream unless a newer one is open already. */
    private closeStreamOf(abortController: AbortController): void {
        if (this.abortController === abortController) this.closeStream();
    }

    public closeStream(): void {
        if (this.abortController) {
            this.abortController.abort();
            this.abortController = null;
        }
        this.streamActive = false;
        this.currentStreamId = '';
        this.connectionSubject.next(false);
    }

    /**
     * Check if stream is currently active
     */
    public isStreamActive(): boolean {
        return this.streamActive;
    }

    /**
     * Get the current stream ID
     */
    public getCurrentStreamId(): string {
        return this.currentStreamId;
    }
}
