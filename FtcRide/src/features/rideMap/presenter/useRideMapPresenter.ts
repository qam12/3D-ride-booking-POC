import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSharedValue, Worklets } from 'react-native-worklets-core';
import {
  FRAMES_BEFORE_PAUSE,
  LOAD_DELAY_MS,
  MODEL_LOAD_TIMEOUT_MS,
} from '../config/sceneConfig';
import { RIDE_WORLDS } from '../model/rideRoute';
import type { Gesture } from '../view/camera/gesture';
import type { FrameStats, FrameWindow } from './frameStats';
import {
  addFrame,
  addWindow,
  EMPTY_WINDOW,
  isWindowComplete,
} from './frameStats';
import type { RideFrame, RideInput, SceneRequest } from './rideFrame';
import {
  advanceRide,
  copyInput,
  createInput,
  INITIAL_FRAME_STATE,
} from './rideFrame';
import { rideWorld } from './renderThreadWorld';
import { useVehicleMarker } from './useVehicleMarker';

export type LoadState = 'waiting' | 'loading' | 'ready' | 'failed';

/** What the cards show about the drive. Updated a few times a second. */
export interface DriveProgress {
  readonly metersLeft: number;
  readonly secondsLeft: number;
  readonly metersPerSecond: number;
  /** 0 at the start of the leg, 1 at its end. */
  readonly fraction: number;
}

const REPORT_INTERVAL_SECONDS = 0.25;

function progressAtStart({
  routeId,
  leg,
}: Pick<SceneRequest, 'routeId' | 'leg'>): DriveProgress {
  const timetable = RIDE_WORLDS[routeId].timetables[leg];
  return {
    metersLeft: timetable.leg.end - timetable.leg.start,
    secondsLeft: timetable.durationSeconds,
    metersPerSecond: 0,
    fraction: 0,
  };
}

const legKey = (rideNumber: number, leg: string) => `${rideNumber}-${leg}`;

function logFrameStats(stats: FrameStats) {
  const average = stats.averageFps.toFixed(1);
  const lowest = stats.lowestFps.toFixed(1);
  console.info(
    `[ride-metrics] ${average} FPS average, ${lowest} lowest, over ${Math.round(
      stats.totalSeconds,
    )} s`,
  );
}

export function useRideMapPresenter(
  request: SceneRequest,
  onArrived: () => void,
) {
  const [loadState, setLoadState] = useState<LoadState>('waiting');
  const [attempt, setAttempt] = useState(0);
  const [report, setReport] = useState({
    key: '',
    progress: progressAtStart(request),
  });
  const [frameStats, setFrameStats] = useState<FrameStats | null>(null);
  /** Null while nothing is loading. */
  const loadStartedAt = useRef<number | null>(null);

  const input = useSharedValue<RideInput>(createInput(request.vehicleId));
  const frameState = useSharedValue(INITIAL_FRAME_STATE);
  const frameWindow = useSharedValue<FrameWindow>(EMPTY_WINDOW);
  const reportSeconds = useSharedValue(0);
  const arrivedKey = useSharedValue('');
  const quietFrames = useSharedValue(0);
  const wasHidden = useSharedValue(true);
  const { marker, trackMarker } = useVehicleMarker();
  const inputRef = useRef(createInput(request.vehicleId));
  const resumeRef = useRef<(() => void) | null>(null);

  /** Starts drawing again after the map was paused. */
  const wake = useCallback(() => {
    quietFrames.value = 0;
    resumeRef.current?.();
  }, [quietFrames]);

  const updateInput = useCallback(
    (change: Partial<RideInput>) => {
      inputRef.current = { ...inputRef.current, ...change };
      input.value = inputRef.current;
      wake();
    },
    [input, wake],
  );

  const [hasLoaded, setHasLoaded] = useState(false);
  useEffect(() => {
    updateInput({ ...request, isDriving: request.isDriving && hasLoaded });
  }, [hasLoaded, request, updateInput]);

  useEffect(() => {
    if (loadState === 'waiting') {
      const timer = setTimeout(() => setLoadState('loading'), LOAD_DELAY_MS);
      return () => clearTimeout(timer);
    }
    if (loadState === 'loading') {
      loadStartedAt.current = Date.now();
      const timer = setTimeout(
        () => setLoadState('failed'),
        MODEL_LOAD_TIMEOUT_MS,
      );
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [attempt, loadState]);

  const isVisible = request.isVisible && request.view !== 'overview';
  const latestStats = useRef(frameStats);
  latestStats.current = frameStats;
  useEffect(() => {
    if (!isVisible) {
      return undefined;
    }
    setFrameStats(null);
    return () => {
      if (latestStats.current) {
        logFrameStats(latestStats.current);
      }
    };
  }, [isVisible]);

  const onArrivedRef = useRef(onArrived);
  onArrivedRef.current = onArrived;
  const reportArrival = useMemo(
    () =>
      Worklets.createRunOnJS((key: string) => {
        const { rideNumber, leg } = inputRef.current;
        // A cancelled ride may still report from the render thread.
        if (key === legKey(rideNumber, leg)) {
          onArrivedRef.current();
        }
      }),
    [],
  );
  const reportProgress = useMemo(
    () =>
      Worklets.createRunOnJS(
        (
          key: string,
          metersLeft: number,
          secondsLeft: number,
          metersPerSecond: number,
          fraction: number,
        ) =>
          setReport({
            key,
            progress: { metersLeft, secondsLeft, metersPerSecond, fraction },
          }),
      ),
    [],
  );
  const reportWindow = useMemo(
    () =>
      Worklets.createRunOnJS((frames: number, seconds: number) =>
        setFrameStats(stats => addWindow(stats, { frames, seconds })),
      ),
    [],
  );

  /** Runs on Filament's render thread, once per frame. */
  const advanceFrame = useCallback(
    (elapsedSeconds: number): RideFrame => {
      'worklet';
      const current = copyInput(input.value);
      const world = rideWorld(current.routeId);
      const frame = advanceRide(
        frameState.value,
        current,
        elapsedSeconds,
        world,
      );
      frameState.value = frame.state;
      trackMarker(frame.marker, current.viewHeight);

      const key = `${current.rideNumber}-${current.leg}`;
      if (current.isDriving) {
        const { leg } = world.timetables[current.leg];
        reportSeconds.value += elapsedSeconds;
        if (reportSeconds.value >= REPORT_INTERVAL_SECONDS) {
          reportSeconds.value = 0;
          reportProgress(
            key,
            leg.end - frame.distance,
            frame.secondsLeft,
            frame.speed,
            (frame.distance - leg.start) / (leg.end - leg.start),
          );
        }
        if (frame.hasArrived && arrivedKey.value !== key) {
          arrivedKey.value = key;
          reportArrival(key);
        }
      }

      if (current.isVisible && current.view !== 'overview') {
        const nextWindow = wasHidden.value
          ? { frames: 0, seconds: 0 }
          : addFrame(frameWindow.value, elapsedSeconds);
        wasHidden.value = false;
        if (isWindowComplete(nextWindow)) {
          reportWindow(nextWindow.frames, nextWindow.seconds);
          frameWindow.value = { frames: 0, seconds: 0 };
        } else {
          frameWindow.value = nextWindow;
        }
      } else {
        // The time spent paused must not count as one slow frame.
        wasHidden.value = true;
      }
      return frame;
    },
    [
      arrivedKey,
      frameState,
      frameWindow,
      input,
      reportArrival,
      reportProgress,
      reportSeconds,
      reportWindow,
      trackMarker,
      wasHidden,
    ],
  );

  /** True once a hidden or still map has drawn enough frames. */
  const shouldPause = useCallback(
    (isStill: boolean): boolean => {
      'worklet';
      if (input.value.isVisible && !isStill) {
        quietFrames.value = 0;
        return false;
      }
      quietFrames.value += 1;
      return quietFrames.value > FRAMES_BEFORE_PAUSE;
    },
    [input, quietFrames],
  );

  /** Asked again on the JS thread, because the request may be out of date. */
  const canPause = useCallback(() => {
    const { isVisible: isShown, isTouching, view } = inputRef.current;
    return !isShown || (view === 'overview' && !isTouching);
  }, []);

  const setResume = useCallback((resume: (() => void) | null) => {
    resumeRef.current = resume;
  }, []);

  const applyGesture = useCallback(
    ({ dx, dy, scale }: Gesture) => {
      const { dragX, dragY, zoom } = inputRef.current;
      updateInput({
        dragX: dragX + dx,
        dragY: dragY + dy,
        zoom: zoom * scale,
      });
    },
    [updateInput],
  );
  const setTouching = useCallback(
    (isTouching: boolean) => updateInput({ isTouching }),
    [updateInput],
  );
  const setViewHeight = useCallback(
    (viewHeight: number) => updateInput({ viewHeight }),
    [updateInput],
  );

  /** Also called when another map style starts and finishes loading. */
  const onLoadedChange = useCallback(
    (isLoaded: boolean) => {
      wake();
      if (!isLoaded) {
        setLoadState('loading');
        return;
      }
      if (loadStartedAt.current !== null) {
        const seconds = (Date.now() - loadStartedAt.current) / 1000;
        console.info(`[ride-metrics] map ready in ${seconds.toFixed(2)} s`);
        loadStartedAt.current = null;
      }
      setHasLoaded(true);
      setLoadState('ready');
    },
    [wake],
  );

  const retry = useCallback(() => {
    setAttempt(current => current + 1);
    setLoadState('loading');
  }, []);

  const isCurrent = report.key === legKey(request.rideNumber, request.leg);
  return {
    loadState,
    attempt,
    frameStats,
    /** Null while the map is covered. */
    marker: loadState === 'ready' ? marker : null,
    progress: isCurrent ? report.progress : progressAtStart(request),
    advanceFrame,
    shouldPause,
    canPause,
    setResume,
    hasLoaded,
    applyGesture,
    setTouching,
    setViewHeight,
    onLoadedChange,
    retry,
  };
}

export type RideMapPresenter = ReturnType<typeof useRideMapPresenter>;
