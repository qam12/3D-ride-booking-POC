import { TRIP_MAP } from '../../config/bookingConfig';
import { placeMap } from '../mapPlacement';

const { sizeMeters, route } = TRIP_MAP;
const WIDTH = 360;

/** The map window with the sheet open and closed, on phones of two heights. */
it.each([
  [140, 160],
  [140, 420],
  [140, 560],
])('shows the whole route and leaves no gaps (%d, %d)', (top, height) => {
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
