import React from 'react';
import { Animated } from 'react-native';
import type { ReactTestRenderer } from 'react-test-renderer';
import { act, create } from 'react-test-renderer';
import { DEFAULT_ROUTE_ID } from '../../../../model/routes/routes.data';
import { RIDE_OPTIONS } from '../../../booking/config/bookingConfig';
import { DEMO_DRIVERS } from '../../config/demoData';
import type { RidePhase } from '../../model/rideFlow';
import { RideScreen } from '../RideScreen';

jest.useFakeTimers();

const PLATE = 'BKR-482';
const marker = {
  offset: new Animated.ValueXY(),
  opacity: new Animated.Value(1),
};
const nothing = () => {};

function markersIn(phase: RidePhase, isMapReady = true) {
  let renderer: ReactTestRenderer | undefined;
  act(() => {
    renderer = create(
      <RideScreen
        actions={{
          acceptOffer: nothing,
          startWalking: nothing,
          enterVehicle: nothing,
          cancel: nothing,
          finish: nothing,
        }}
        flow={{
          phase,
          rideNumber: 1,
          request: {
            routeId: DEFAULT_ROUTE_ID,
            option: RIDE_OPTIONS[1],
            fare: 250,
          },
          offer: { driver: DEMO_DRIVERS[1], plate: PLATE, pin: '4827' },
          freeWaitEndsAt: null,
        }}
        mapOptions={{
          styleId: 'original',
          setStyleId: nothing,
          dimension: '3D',
          setDimension: nothing,
          isMenuOpen: false,
          toggleMenu: nothing,
          closeMenu: nothing,
        }}
        marker={isMapReady ? marker : null}
        progress={{
          metersLeft: 0,
          secondsLeft: 0,
          metersPerSecond: 0,
          fraction: 1,
        }}
      />,
    );
  });
  const found = renderer?.root.findAll(
    node => node.props.testID === 'vehicle-marker',
  );
  const plates = found?.[0]?.findAll(node => node.props.children === PLATE);
  act(() => renderer?.unmount());
  return { isShown: Boolean(found?.length), hasPlate: Boolean(plates?.length) };
}

it.each(['driverHere', 'waiting'] as const)(
  'marks the vehicle with its number while %s',
  phase => {
    expect(markersIn(phase)).toEqual({ isShown: true, hasPlate: true });
    expect(markersIn(phase, false).isShown).toBe(false);
  },
);

it.each(['finding', 'approaching', 'onTrip', 'arrived'] as const)(
  'does not mark the vehicle while %s',
  phase => {
    expect(markersIn(phase).isShown).toBe(false);
  },
);
