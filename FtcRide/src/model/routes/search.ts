import type { Place } from './places';
import { ROUTE_PLACES } from './places';
import type { RouteId } from './routes.data';
import { ROUTE_IDS } from './routes.data';

/** Which end of a ride is searched: pickups or drop-offs. */
export type RouteEnd = 'from' | 'to';

export interface PlaceMatch {
  readonly routeId: RouteId;
  readonly place: Place;
}

/** Capitals, punctuation and extra spaces make no difference. */
const typedWords = (text: string) =>
  text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(word => word.length > 0);

export const hasWords = (text: string) => typedWords(text).length > 0;

/** Every typed word has to be part of a word that the place accepts. */
export function searchPlaces(
  end: RouteEnd,
  text: string,
): readonly PlaceMatch[] {
  const typed = typedWords(text);
  if (typed.length === 0) {
    return [];
  }
  return ROUTE_IDS.map(routeId => ({
    routeId,
    place: ROUTE_PLACES[routeId][end],
  })).filter(({ place }) =>
    typed.every(word => place.words.some(accepted => accepted.includes(word))),
  );
}
