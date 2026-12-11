import type * as ApiStart from '@swimresults/api/start';
import {Start} from "./start.model";

/**
 * One ranking of an event with its starts (`GET start/meet/:m/event/:e/results`).
 * `ranked`: the starts and their `rank` come from the imported ranking, already sorted; otherwise the starts of the
 * ranking's birth years, whose places have to be computed from the times.
 */
export type StartResults = Omit<ApiStart.EventStartResultRequestDto, 'starts'> & {
    starts: Start[] | null;
};
