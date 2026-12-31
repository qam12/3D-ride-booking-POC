import { ROUTE_IDS } from '../../../../model/routes/routes.data';
import { TRIP_MAP_METERS, TRIP_MAPS } from '../../config/bookingConfig';
import { placeMap } from '../mapPlacement';

const WIDTH = 360;

/** The map window with the sheet open and closed, on phones of two heights. */
it.each(
  ROUTE_IDS.flatMap(
    id =>
      [
        [id, 140, 160],
        [id, 140, 420],
        [id, 140, 560],
      ] as const,
  ),
)('shows all of %s and leaves no gaps (%d, %d)', (id, top, height) => {
  const sizeMeters = TRIP_MAP_METERS;
  const { route } = TRIP_MAPS[id];
  const area = { left: 0, top: 68, width: WIDTH, height: top + height - 28 };
  const window = { left: 32, top, width: WIDTH - 64, height };
  const place = placeMap(sizeMeters, route, window, area);

  expect(place.left).toBeLessThanOrEqual(0);
  expect(place.top).toBeLessThanOrEqual(area.top);
  const mapSize = sizeMeters * place.scale;
  expect(place.left + mapSize).toBeGreaterThanOrEqual(area.width);
  expect(place.top + mapSize).toBeGreaterThanOrEqual(area.top + area.height);

  const routeTop = place.top + route.top * place.scale;
  const routeLeft = place.left + route.left * place.scale;
  expect(routeTop).toBeGreaterThan(top - 10);
  expect(routeTop + route.height * place.scale).toBeLessThan(top + height + 10);
  expect(routeLeft).toBeGreaterThanOrEqual(0);
  expect(routeLeft + route.width * place.scale).toBeLessThanOrEqual(WIDTH);
});
