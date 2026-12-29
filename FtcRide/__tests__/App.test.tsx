import React from 'react';
import type { ReactTestRenderer } from 'react-test-renderer';
import { act, create } from 'react-test-renderer';
import App from '../App';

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
  return { screen, findLabel, pressLabel, changeFare };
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
  expect(isSelected('3D map')).toBe(true);
  expect(isSelected('Original map style')).toBe(true);
  pressLabel('2D map');
  pressLabel('Clean map style');
  expect(isSelected('2D map')).toBe(true);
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
