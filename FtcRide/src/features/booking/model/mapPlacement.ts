export interface Rect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface MapPlacement {
  readonly scale: number;
  readonly left: number;
  readonly top: number;
}

/** Moves the map just enough to cover from `start` to `end`. */
const coverRange = (
  position: number,
  mapSize: number,
  start: number,
  end: number,
) => Math.min(Math.max(position, end - mapSize), start);

/**
 * Places a square map so the route is as large as possible inside `window`,
 * while the map still covers `area`.
 */
export function placeMap(
  mapSize: number,
  route: Rect,
  window: Rect,
  area: Rect,
): MapPlacement {
  const fit = Math.min(
    window.width / route.width,
    window.height / route.height,
  );
  const cover = Math.max(area.width, area.height) / mapSize;
  const scale = Math.max(fit, cover);
  const size = mapSize * scale;
  const centreX = window.left + window.width / 2;
  const centreY = window.top + window.height / 2;
  const left = centreX - (route.left + route.width / 2) * scale;
  const top = centreY - (route.top + route.height / 2) * scale;
  return {
    scale,
    left: coverRange(left, size, area.left, area.left + area.width),
    top: coverRange(top, size, area.top, area.top + area.height),
  };
}
