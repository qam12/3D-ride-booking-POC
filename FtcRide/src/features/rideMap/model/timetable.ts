import { clamp, lerp, shortestAngleDelta } from './math';
import { positionAtDistance } from './route';
import type { Route } from './types';

/** Part of the route, as distances from its start. */
export interface Leg {
  readonly start: number;
  readonly end: number;
}

export interface DrivingLimits {
  readonly cruiseSpeed: number;
  readonly maxSidewaysAcceleration: number;
  readonly acceleration: number;
  readonly braking: number;
}

/** Where the vehicle is, and how fast it goes, at every moment of a leg. */
export interface Timetable {
  readonly leg: Leg;
  readonly durationSeconds: number;
  readonly stepSeconds: number;
  readonly distances: readonly number[];
  readonly speeds: readonly number[];
}

export interface VehicleLocation {
  /** From the start of the whole route, in metres. */
  readonly distance: number;
  readonly speed: number;
}

const STEP_METERS = 1;
const STEP_SECONDS = 0.1;
const BEND_REACH_METERS = 8;

function headingBetween(route: Route, from: number, to: number): number {
  const a = positionAtDistance(route, from);
  const b = positionAtDistance(route, to);
  return Math.atan2(b[0] - a[0], b[2] - a[2]);
}

function bendSpeed(
  route: Route,
  distance: number,
  limits: DrivingLimits,
): number {
  const before = Math.max(distance - BEND_REACH_METERS, 0);
  const after = Math.min(distance + BEND_REACH_METERS, route.totalLength);
  const turn = Math.abs(
    shortestAngleDelta(
      headingBetween(route, before, distance),
      headingBetween(route, distance, after),
    ),
  );
  const curvature = Number.isFinite(turn) ? turn / BEND_REACH_METERS : 0;
  return curvature > 0
    ? Math.sqrt(limits.maxSidewaysAcceleration / curvature)
    : Infinity;
}

/** The fastest speed at each metre that still allows smooth pulling and braking. */
function planSpeeds(route: Route, leg: Leg, limits: DrivingLimits) {
  const steps = Math.max(Math.round((leg.end - leg.start) / STEP_METERS), 2);
  const stepMeters = (leg.end - leg.start) / steps;
  const speeds = Array.from({ length: steps + 1 }, (_, i) =>
    i === 0 || i === steps
      ? 0
      : Math.min(
          limits.cruiseSpeed,
          bendSpeed(route, leg.start + i * stepMeters, limits),
        ),
  );
  const reachable = (from: number, rate: number) =>
    Math.sqrt(from * from + 2 * rate * stepMeters);
  for (let i = 1; i <= steps; i++) {
    speeds[i] = Math.min(
      speeds[i],
      reachable(speeds[i - 1], limits.acceleration),
    );
  }
  for (let i = steps - 1; i >= 0; i--) {
    speeds[i] = Math.min(speeds[i], reachable(speeds[i + 1], limits.braking));
  }
  return { speeds, stepMeters };
}

export function createTimetable(
  route: Route,
  leg: Leg,
  limits: DrivingLimits,
): Timetable {
  const { speeds, stepMeters } = planSpeeds(route, leg, limits);
  const times = [0];
  for (let i = 1; i < speeds.length; i++) {
    times.push(times[i - 1] + (2 * stepMeters) / (speeds[i - 1] + speeds[i]));
  }
  const durationSeconds = times[times.length - 1];
  const samples = Math.ceil(durationSeconds / STEP_SECONDS) + 1;
  const distances: number[] = [];
  const sampledSpeeds: number[] = [];
  let segment = 0;
  for (let i = 0; i < samples; i++) {
    const time = Math.min(i * STEP_SECONDS, durationSeconds);
    while (segment < times.length - 2 && times[segment + 1] < time) {
      segment++;
    }
    const elapsed = time - times[segment];
    const duration = times[segment + 1] - times[segment];
    const speed = lerp(
      speeds[segment],
      speeds[segment + 1],
      elapsed / duration,
    );
    distances.push(
      leg.start +
        segment * stepMeters +
        ((speeds[segment] + speed) / 2) * elapsed,
    );
    sampledSpeeds.push(speed);
  }
  return {
    leg,
    durationSeconds,
    stepSeconds: STEP_SECONDS,
    distances,
    speeds: sampledSpeeds,
  };
}

/**
 * Where the vehicle is after driving for some seconds. A GPS source can
 * replace this later by returning its latest position on the route.
 */
export function locationAt(
  timetable: Timetable,
  seconds: number,
): VehicleLocation {
  'worklet';
  const last = timetable.distances.length - 1;
  const position = clamp(seconds / timetable.stepSeconds, 0, last);
  const index = Math.min(Math.floor(position), last - 1);
  const fraction = position - index;
  return {
    distance: lerp(
      timetable.distances[index],
      timetable.distances[index + 1],
      fraction,
    ),
    speed: lerp(timetable.speeds[index], timetable.speeds[index + 1], fraction),
  };
}
