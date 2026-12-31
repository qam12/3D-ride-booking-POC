import type { RouteId } from './routes.data';

export interface Place {
  readonly title: string;
  readonly detail: string;
  /** What a user may type to find it, in lower case. */
  readonly words: readonly string[];
}

export interface RoutePlaces {
  readonly from: Place;
  readonly to: Place;
  /** The same places as they read inside a sentence. */
  readonly driversNear: string;
  readonly waitingOn: string;
  readonly headingTo: string;
  readonly arrived: string;
}

const KORANGI_WORDS = ['korangi', 'road', 'rd'];
const SHAHRAH_WORDS = ['shahrah', 'share', 'e', 'faisal'];

export const ROUTE_PLACES: Readonly<Record<RouteId, RoutePlaces>> = {
  'korangi-ftc': {
    from: {
      title: 'Korangi Road',
      detail: 'Pickup beside the flyover ramp',
      words: KORANGI_WORDS,
    },
    to: {
      title: 'Opposite FTC Building',
      detail: 'Shahrah-e-Faisal',
      words: [
        'opposite',
        'ftc',
        'building',
        'financial',
        'trade',
        'centre',
        'center',
        ...SHAHRAH_WORDS,
      ],
    },
    driversNear: 'Korangi Road',
    waitingOn: 'Korangi Road',
    headingTo: 'FTC Building',
    arrived: 'You’ve arrived at FTC',
  },
  'gora-korangi': {
    from: {
      title: 'Opposite Gora Qabristan',
      detail: 'Shahrah-e-Faisal',
      words: [
        'opposite',
        'gora',
        'qabristan',
        'kabristan',
        'kaburistan',
        'qabaristan',
        'qabrustan',
        'christian',
        'cemetery',
        'graveyard',
        'aisha',
        'ayesha',
        'bawany',
        'bawani',
        'college',
        ...SHAHRAH_WORDS,
      ],
    },
    to: {
      title: 'Korangi Road',
      detail: 'After the FTC Flyover',
      words: KORANGI_WORDS,
    },
    driversNear: 'Gora Qabristan',
    waitingOn: 'Shahrah-e-Faisal',
    headingTo: 'Korangi Road',
    arrived: 'You’ve reached Korangi Road',
  },
};
