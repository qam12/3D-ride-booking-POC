import type { RouteEnd } from '../search';
import { searchPlaces } from '../search';

const GORA = 'Opposite Gora Qabristan';
const FTC = 'Opposite FTC Building';
const KORANGI = 'Korangi Road';

const find = (end: RouteEnd, text: string) =>
  searchPlaces(end, text).map(({ routeId, place }) => [routeId, place.title]);

it.each([
  ['from', 'gora kaburistan', 'gora-korangi', GORA],
  ['from', 'gora kabu', 'gora-korangi', GORA],
  ['from', 'share - e - faisal', 'gora-korangi', GORA],
  ['from', '  SHAHRAH-e-Faisal ', 'gora-korangi', GORA],
  ['from', 'aisha bawani', 'gora-korangi', GORA],
  ['from', 'kor', 'korangi-ftc', KORANGI],
  ['to', 'ftc', 'korangi-ftc', FTC],
  ['to', 'Korangi', 'gora-korangi', KORANGI],
] as const)('%s: "%s" finds only %s', (end, text, routeId, title) => {
  expect(find(end, text)).toEqual([[routeId, title]]);
});

it.each([
  ['from', 'clifton'],
  ['to', 'clifton'],
  ['from', 'ftc'],
  ['to', 'gora'],
  ['from', 'korangi clifton'],
  ['from', ''],
  ['from', ' - '],
] as const)('%s: "%s" finds nothing', (end, text) => {
  expect(find(end, text)).toEqual([]);
});
