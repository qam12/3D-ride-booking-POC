import { useMemo, useRef } from 'react';
import type { PanResponderGestureState } from 'react-native';
import { Animated, PanResponder } from 'react-native';
import { clampSheetOffset, shouldSheetOpen } from '../model/sheet';

/** Movement, in dp, before a touch counts as a drag instead of a tap. */
const DRAG_THRESHOLD = 5;

const isVerticalDrag = ({ dx, dy }: PanResponderGestureState) =>
  Math.abs(dy) > DRAG_THRESHOLD && Math.abs(dy) > Math.abs(dx);

/**
 * Drives `closing` from 0 (open) to 1 (closed). `travel` is how far, in dp,
 * the sheet moves between the two.
 */
export function useSheetDrag(
  closing: Animated.Value,
  travel: number,
  onOpenChange: (isOpen: boolean) => void,
) {
  const latest = useRef({ travel, onOpenChange });
  latest.current = { travel, onOpenChange };

  return useMemo(() => {
    let dragStart = 0;
    let isOpen = true;
    let listScroll = 0;

    const offsetAfter = (dy: number) =>
      clampSheetOffset(dragStart + dy, latest.current.travel);
    const settle = (open: boolean) => {
      isOpen = open;
      latest.current.onOpenChange(open);
      // The JS driver keeps touch areas in step with where the sheet is drawn.
      Animated.spring(closing, {
        toValue: open ? 0 : 1,
        bounciness: 0,
        speed: 16,
        useNativeDriver: false,
      }).start();
    };

    const createHandlers = (
      canDrag: (gesture: PanResponderGestureState) => boolean,
    ) =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_, gesture) =>
          latest.current.travel > 0 &&
          isVerticalDrag(gesture) &&
          canDrag(gesture),
        onPanResponderGrant: () => {
          closing.stopAnimation(value => {
            dragStart = value * latest.current.travel;
          });
        },
        onPanResponderMove: (_, { dy }) =>
          closing.setValue(offsetAfter(dy) / latest.current.travel),
        onPanResponderRelease: (_, { dy, vy }) =>
          settle(shouldSheetOpen(offsetAfter(dy), vy, latest.current.travel)),
        onPanResponderTerminate: () => settle(isOpen),
        onPanResponderTerminationRequest: () => false,
      }).panHandlers;

    return {
      headerHandlers: createHandlers(() => true),
      // The list keeps every drag it can use to scroll.
      listHandlers: createHandlers(
        ({ dy }) => !isOpen || (dy > 0 && listScroll <= 0),
      ),
      toggle: () => settle(!isOpen),
      setListScroll: (scroll: number) => {
        listScroll = scroll;
      },
    };
  }, [closing]);
}
