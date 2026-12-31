import React from 'react';
import { BackHandler } from 'react-native';
import type { ReactTestRenderer } from 'react-test-renderer';
import { act, create } from 'react-test-renderer';
import App from '../App';
import { RIDE_WORLDS } from '../src/features/rideMap/model/rideRoute';
import * as mapPresenter from '../src/features/rideMap/presenter/useRideMapPresenter';
import type { RouteId } from '../src/model/routes/routes.data';

jest.useFakeTimers();

function renderApp() {
  let renderer: ReactTestRenderer | undefined;
  act(() => {
    renderer = create(<App />);
  });
  if (!renderer) {
    throw new Error('The app did not render.');
  }
  const { root } = renderer;
  const screen = () => JSON.stringify(renderer?.toJSON());
  const findLabel = (label: string) =>
    root.findAll(
      node => node.props.accessibilityLabel === label && node.props.onPress,
    )[0];
  const pressLabel = (label: string) =>
    act(() => {
      findLabel(label).props.onPress();
    });
  const changeFare = (actionName: string) =>
    act(() => {
      root
        .findAll(node => node.props.onAccessibilityAction)[0]
        .props.onAccessibilityAction({ nativeEvent: { actionName } });
    });
  act(() => {
    root
      .findAll(node => node.props.testID === 'booking-screen')[0]
      .props.onLayout({ nativeEvent: { layout: { width: 360, height: 753 } } });
  });
  const input = (label: string) =>
    root.findAll(
      node => node.props.accessibilityLabel === label && node.props.onFocus,
    )[0].props;
  const type = (label: string, text: string) => {
    act(() => input(label).onFocus());
    act(() => input(label).onChangeText(text));
  };
  const pressSearchKey = (label: string) =>
    act(() => input(label).onSubmitEditing());
  return {
    screen,
    findLabel,
    pressLabel,
    changeFare,
    input,
    type,
    pressSearchKey,
  };
}

it('changes the fare of the selected vehicle', () => {
  const { screen, findLabel, pressLabel, changeFare } = renderApp();
  expect(screen()).toContain('PKR100');
  expect(screen()).toContain('Fair price');
  pressLabel('Car');
  changeFare('increment');
  expect(screen()).toContain('PKR260');
  expect(screen()).toContain('Above fair price');
  expect(findLabel('Find a car')).toBeDefined();
});

it('stops lowering the fare at the minimum', () => {
  const { screen, changeFare } = renderApp();
  for (let i = 0; i < 5; i++) {
    changeFare('decrement');
  }
  expect(screen()).toContain('PKR70');
});

it('offers both maps and both 3D styles while booking', () => {
  const { findLabel, pressLabel } = renderApp();
  const isSelected = (label: string) =>
    findLabel(label).props.accessibilityState.selected;
  pressLabel('Map options');
  expect(isSelected('2D map')).toBe(true);
  expect(isSelected('Original map style')).toBe(true);
  pressLabel('3D map');
  pressLabel('Clean map style');
  expect(isSelected('3D map')).toBe(true);
  expect(isSelected('Clean map style')).toBe(true);
  pressLabel('Close map menu');
  expect(findLabel('2D map')).toBeUndefined();
});

it('keeps the ride going when the map style changes', () => {
  const { screen, findLabel, pressLabel } = renderApp();
  pressLabel('Find a bike');
  wait(5_000);
  pressLabel('Accept');
  pressLabel('Map options');
  expect(findLabel('2D map')).toBeUndefined();
  pressLabel('Clean map style');
  expect(screen()).toContain('away, 0 km/h');
});

const wait = (milliseconds: number) =>
  act(() => {
    jest.advanceTimersByTime(milliseconds);
  });

it('asks before accepting a driver, then can be cancelled', () => {
  const { screen, findLabel, pressLabel } = renderApp();
  pressLabel('Find a bike');
  expect(screen()).toContain('Finding your bike');
  expect(screen()).toContain('Preparing the map');
  wait(5_000);
  pressLabel('Accept');
  expect(screen()).toContain('away, 0 km/h');
  pressLabel('Cancel ride');
  expect(findLabel('Find a bike')).toBeDefined();
});

it('never starts a ride before Accept, also after a cancelled one', () => {
  const { screen, findLabel, pressLabel } = renderApp();
  for (let ride = 0; ride < 2; ride++) {
    pressLabel('Find a bike');
    wait(120_000);
    expect(findLabel('Accept')).toBeDefined();
    expect(screen()).not.toContain('km/h');
    pressLabel('Accept');
    expect(screen()).toContain('away, 0 km/h');
    pressLabel('Cancel ride');
  }
});

it('does not find a driver after the request was cancelled', () => {
  const { screen, pressLabel } = renderApp();
  pressLabel('Find a bike');
  pressLabel('Cancel ride');
  wait(10_000);
  expect(screen()).not.toContain('rating,');
});

it('offers a retry when the map does not load', () => {
  const { screen, pressLabel } = renderApp();
  pressLabel('Find a bike');
  wait(1_000);
  wait(60_000);
  expect(screen()).toContain('Try again');
  pressLabel('Try again');
  expect(screen()).toContain('Preparing the map');
});

it('opens the developer screen from a hidden gesture only', () => {
  const { screen, pressLabel } = renderApp();
  expect(screen()).not.toContain('FPS');
  pressLabel('Map options');
  pressLabel('About this demo');
  expect(screen()).toContain('invented');
  for (let i = 0; i < 7; i++) {
    pressLabel('About FtcRide');
  }
  expect(screen()).toContain('Measuring');
  pressLabel('Close');
  expect(screen()).toContain('Find a bike');
});

it('closes and opens the sheet from its handle', () => {
  const { findLabel, pressLabel } = renderApp();
  const isExpanded = () =>
    findLabel('Ride options').props.accessibilityState.expanded;
  expect(isExpanded()).toBe(true);
  pressLabel('Ride options');
  expect(isExpanded()).toBe(false);
  pressLabel('Ride options');
  expect(isExpanded()).toBe(true);
});

const KORANGI_CARD = 'From Korangi Road to Opposite FTC Building';
const GORA_CARD = 'From Opposite Gora Qabristan to Korangi Road';
const KORANGI_ROUTE = 'Korangi Road to Opposite FTC Building, 0.7 km, 2 min';
const GORA_ROUTE = 'Opposite Gora Qabristan to Korangi Road, 0.7 km, 2 min';

describe('where to', () => {
  it('suggests both rides before anything is typed', () => {
    const { screen, findLabel, pressLabel } = renderApp();
    pressLabel(KORANGI_CARD);
    expect(screen()).toContain('Suggested routes');
    const isSelected = (label: string) =>
      findLabel(label).props.accessibilityState.selected;
    expect(isSelected(KORANGI_ROUTE)).toBe(true);
    expect(isSelected(GORA_ROUTE)).toBe(false);
    pressLabel(GORA_ROUTE);
    expect(findLabel(GORA_CARD)).toBeDefined();
    expect(findLabel(GORA_ROUTE)).toBeUndefined();
  });

  it('finds a pickup, and takes its whole route', () => {
    const { screen, findLabel, pressLabel, input, type } = renderApp();
    pressLabel(KORANGI_CARD);
    type('From', 'gora kabu');
    expect(input('To').value).toBe('Opposite FTC Building');
    expect(screen()).toContain('Or pick a full route');
    pressLabel('Opposite Gora Qabristan, Shahrah-e-Faisal');
    expect(findLabel(GORA_CARD)).toBeDefined();
  });

  it('empties an input when it is tapped', () => {
    const { pressLabel, input } = renderApp();
    pressLabel(KORANGI_CARD);
    expect(input('To').value).toBe('Opposite FTC Building');
    act(() => input('To').onFocus());
    expect(input('To').value).toBe('');
    expect(input('To').placeholder).toBe('Search destination');
    expect(input('From').value).toBe('Korangi Road');
  });

  it('takes the first result with the search key', () => {
    const { findLabel, pressLabel, type, pressSearchKey } = renderApp();
    pressLabel(KORANGI_CARD);
    type('To', 'korangi');
    pressSearchKey('To');
    expect(findLabel(GORA_CARD)).toBeDefined();
  });

  it('says when nothing is found and still offers both rides', () => {
    const { screen, findLabel, pressLabel, type, pressSearchKey } = renderApp();
    pressLabel(KORANGI_CARD);
    type('To', 'Clifton');
    expect(screen()).toContain('No place found here');
    pressSearchKey('To');
    expect(findLabel(KORANGI_ROUTE)).toBeDefined();
    expect(findLabel(GORA_ROUTE)).toBeDefined();
  });

  it('closes with Android Back and keeps the old route', () => {
    const listen = jest.spyOn(BackHandler, 'addEventListener');
    const { findLabel, pressLabel, type } = renderApp();
    pressLabel(KORANGI_CARD);
    type('From', 'gora');
    const goBack = listen.mock.calls[listen.mock.calls.length - 1][1];
    act(() => {
      expect(goBack()).toBe(true);
    });
    listen.mockRestore();
    expect(findLabel(KORANGI_ROUTE)).toBeUndefined();
    expect(findLabel(KORANGI_CARD)).toBeDefined();
  });
});

it('opens on the 2D map, and returns to it only when the user asks', () => {
  const scenes = jest.spyOn(mapPresenter, 'useRideMapPresenter');
  const isShown3D = () =>
    scenes.mock.calls[scenes.mock.calls.length - 1][0].isVisible;
  const { pressLabel } = renderApp();
  expect(isShown3D()).toBe(false);
  pressLabel('Map options');
  pressLabel('3D map');
  expect(isShown3D()).toBe(true);
  pressLabel('Close map menu');
  pressLabel(KORANGI_CARD);
  pressLabel(GORA_ROUTE);
  expect(isShown3D()).toBe(true);
  scenes.mockRestore();
});

interface Ride {
  readonly routeId: RouteId;
  readonly vehicle: 'Bike' | 'Car';
  readonly near: string;
  readonly heading: string;
  readonly arrived: string;
}

const TO_FTC = {
  routeId: 'korangi-ftc',
  near: 'Asking drivers near Korangi Road',
  heading: 'm to FTC Building',
  arrived: 'You’ve arrived at FTC',
} as const;
const TO_KORANGI = {
  routeId: 'gora-korangi',
  near: 'Asking drivers near Gora Qabristan',
  heading: 'm to Korangi Road',
  arrived: 'You’ve reached Korangi Road',
} as const;

it.each<Ride>([
  { ...TO_FTC, vehicle: 'Bike' },
  { ...TO_FTC, vehicle: 'Car' },
  { ...TO_KORANGI, vehicle: 'Bike' },
  { ...TO_KORANGI, vehicle: 'Car' },
])('$routeId by $vehicle runs from booking to arrived', ride => {
  const maps = jest.spyOn(mapPresenter, 'useRideMapPresenter');
  const { screen, findLabel, pressLabel } = renderApp();
  const scene = () => maps.mock.calls[maps.mock.calls.length - 1][0];
  const reachStop = () =>
    act(() => {
      const { calls } = maps.mock;
      calls[calls.length - 1][1]();
    });
  if (ride.routeId === 'gora-korangi') {
    pressLabel(KORANGI_CARD);
    pressLabel(GORA_ROUTE);
  }
  pressLabel(ride.vehicle);
  pressLabel(`Find a ${ride.vehicle.toLowerCase()}`);
  expect(screen()).toContain(ride.near);
  expect(findLabel(KORANGI_CARD) ?? findLabel(GORA_CARD)).toBeUndefined();
  wait(5_000);
  pressLabel('Accept');
  expect(scene()).toMatchObject({
    routeId: ride.routeId,
    vehicleId: ride.vehicle.toLowerCase(),
    leg: 'approach',
    isDriving: true,
  });
  reachStop();
  pressLabel('I’m on my way');
  pressLabel(ride.vehicle === 'Bike' ? 'I’m on the bike' : 'I’m in the car');
  expect(scene()).toMatchObject({ routeId: ride.routeId, leg: 'trip' });
  expect(screen()).toContain(ride.heading);
  const { trip } = RIDE_WORLDS[ride.routeId].timetables;
  const meters = Math.ceil((trip.leg.end - trip.leg.start) / 10) * 10;
  expect(screen()).toContain(`${meters} ${ride.heading}`);
  reachStop();
  expect(screen()).toContain(ride.arrived);
  pressLabel('Done');
  const card = ride.routeId === 'korangi-ftc' ? KORANGI_CARD : GORA_CARD;
  expect(findLabel(card)).toBeDefined();
  maps.mockRestore();
});
