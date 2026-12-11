import type * as ApiStart from '@swimresults/api/start';

/** One ranking (age group, open ranking, Juniorenwertung, …) of an event. */
export type Ranking = ApiStart.Ranking;

/** The place of a start in one ranking; rank 0 = in the ranking without a place (DSQ, DNS, withdrawn). */
export type Rank = ApiStart.Rank;
