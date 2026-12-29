import React, { useRef } from 'react';
import type { GestureResponderEvent } from 'react-native';
import { StyleSheet, View } from 'react-native';
import type { Gesture, TouchPoint } from './gesture';
import { readGesture } from './gesture';

interface CameraTouchLayerProps {
  readonly onGesture: (gesture: Gesture) => void;
  readonly onTouchingChange: (isTouching: boolean) => void;
  readonly onHeightChange: (height: number) => void;
}

const readTouches = (event: GestureResponderEvent): TouchPoint[] =>
  event.nativeEvent.touches.map(({ pageX, pageY }) => ({ pageX, pageY }));

export function CameraTouchLayer(props: CameraTouchLayerProps) {
  const touches = useRef<TouchPoint[]>([]);

  const start = (event: GestureResponderEvent) => {
    touches.current = readTouches(event);
    props.onTouchingChange(true);
  };
  const move = (event: GestureResponderEvent) => {
    const current = readTouches(event);
    const gesture = readGesture(touches.current, current);
    touches.current = current;
    if (gesture) {
      props.onGesture(gesture);
    }
  };
  const end = () => props.onTouchingChange(false);

  return (
    <View
      onLayout={event => props.onHeightChange(event.nativeEvent.layout.height)}
      onMoveShouldSetResponder={() => true}
      onResponderGrant={start}
      onResponderMove={move}
      onResponderRelease={end}
      onResponderTerminate={end}
      onStartShouldSetResponder={() => true}
      style={StyleSheet.absoluteFill}
    />
  );
}
