import routeJson from '../../../../../source-assets/route.json';
import { VEHICLE_ASSETS } from '../../config/assetConfig';
import { blenderToWorld } from '../coordinates';
import { lerpAngle, shortestAngleDelta } from '../math';
import { createRoute, positionAtDistance, positionBeyondEnds } from '../route';
import { poseAtDistance } from '../vehiclePose';

const degrees = (value: number) => (value * Math.PI) / 180;
const axles = { front: 1, rear: 1 };

/** 10 m north on the flat, then 10 m east. */
const cornerRoute = createRoute([
  { x: 0, y: 0, z: 0 },
  { x: 0, y: 10, z: 0 },
  { x: 10, y: 10, z: 0 },
]);

describe('blenderToWorld', () => {
  it('maps Z-up to Y-up with north on -Z', () => {
    expect(blenderToWorld({ x: 1, y: 2, z: 3 })).toEqual([1, 3, -2]);
  });
});

describe('positionAtDistance', () => {
  it('interpolates inside a segment', () => {
    expect(positionAtDistance(cornerRoute, 4)).toEqual([0, 0, -4]);
    expect(positionAtDistance(cornerRoute, 15)).toEqual([5, 0, -10]);
  });

  it('returns a route point exactly', () => {
    expect(positionAtDistance(cornerRoute, 10)).toEqual([0, 0, -10]);
  });

  it('clamps to the start and end', () => {
    expect(positionAtDistance(cornerRoute, -5)).toEqual([0, 0, 0]);
    expect(positionAtDistance(cornerRoute, 999)).toEqual([10, 0, -10]);
  });

  it('can continue straight past both ends', () => {
    expect(positionBeyondEnds(cornerRoute, -3)).toEqual([0, 0, 3]);
    expect(positionBeyondEnds(cornerRoute, 24)).toEqual([14, 0, -10]);
    expect(positionBeyondEnds(cornerRoute, 4)).toEqual([0, 0, -4]);
  });

  it('rejects a route with fewer than two points', () => {
    expect(() => createRoute([{ x: 0, y: 0, z: 0 }])).toThrow();
  });
});

describe('heading wrap-around', () => {
  it('turns the short way across +/-180 degrees', () => {
    expect(shortestAngleDelta(degrees(170), degrees(-170))).toBeCloseTo(
      degrees(20),
    );
    expect(shortestAngleDelta(degrees(-170), degrees(170))).toBeCloseTo(
      degrees(-20),
    );
    expect(lerpAngle(degrees(170), degrees(-170), 0.5)).toBeCloseTo(
      degrees(180),
    );
  });

  it('handles angles more than one turn apart', () => {
    expect(shortestAngleDelta(0, degrees(730))).toBeCloseTo(degrees(10));
  });
});

describe('poseAtDistance', () => {
  it('faces north, then east (a clockwise turn is negative yaw)', () => {
    expect(poseAtDistance(cornerRoute, 5, axles).headingRadians).toBeCloseTo(0);
    expect(poseAtDistance(cornerRoute, 15, axles).headingRadians).toBeCloseTo(
      degrees(-90),
    );
  });

  it('blends the heading through a corner', () => {
    expect(poseAtDistance(cornerRoute, 10, axles).headingRadians).toBeCloseTo(
      degrees(-45),
    );
  });

  it('pitches up on a climb', () => {
    const climb = createRoute([
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 10, z: 10 },
    ]);
    expect(poseAtDistance(climb, 5, axles).pitchRadians).toBeCloseTo(
      degrees(45),
    );
  });

  it('keeps both axles on the route at each end', () => {
    expect(poseAtDistance(cornerRoute, 0, axles).position[2]).toBeCloseTo(-1);
    expect(poseAtDistance(cornerRoute, 20, axles).position[0]).toBeCloseTo(9);
  });
});

describe('the FTC route', () => {
  const route = createRoute(routeJson.points);

  it('is about 860 m long and climbs the 9 m flyover', () => {
    expect(route.totalLength).toBeCloseTo(860, 0);
    expect(Math.max(...route.points.map(point => point[1]))).toBeCloseTo(9.05);
  });

  it.each(Object.values(VEHICLE_ASSETS))(
    'turns $label smoothly along the whole route',
    vehicle => {
      const stepMeters = 0.25;
      const maxTurnPerStep = degrees(2);
      let previous = poseAtDistance(route, 0, vehicle.axles);
      let largestTurn = 0;
      for (let d = stepMeters; d <= route.totalLength; d += stepMeters) {
        const pose = poseAtDistance(route, d, vehicle.axles);
        const turn = shortestAngleDelta(
          previous.headingRadians,
          pose.headingRadians,
        );
        largestTurn = Math.max(largestTurn, Math.abs(turn));
        previous = pose;
      }
      expect(largestTurn).toBeLessThan(maxTurnPerStep);
    },
  );
});
