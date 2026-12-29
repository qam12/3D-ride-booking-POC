/** Frames counted since the last report. Lives on the render thread. */
export interface FrameWindow {
  readonly frames: number;
  readonly seconds: number;
}

export interface FrameStats {
  readonly currentFps: number;
  readonly averageFps: number;
  /** The slowest one-second window. */
  readonly lowestFps: number;
  readonly totalFrames: number;
  readonly totalSeconds: number;
}

export const EMPTY_WINDOW: FrameWindow = { frames: 0, seconds: 0 };

const WINDOW_SECONDS = 1;
/** A longer gap means the app was in the background, not a slow frame. */
const BACKGROUND_GAP_SECONDS = 5;

export function addFrame(
  window: FrameWindow,
  elapsedSeconds: number,
): FrameWindow {
  'worklet';
  if (!(elapsedSeconds > 0) || elapsedSeconds > BACKGROUND_GAP_SECONDS) {
    return { frames: 0, seconds: 0 };
  }
  return {
    frames: window.frames + 1,
    seconds: window.seconds + elapsedSeconds,
  };
}

export function isWindowComplete(window: FrameWindow): boolean {
  'worklet';
  return window.seconds >= WINDOW_SECONDS;
}

export function addWindow(
  stats: FrameStats | null,
  window: FrameWindow,
): FrameStats {
  const currentFps = window.frames / window.seconds;
  const totalFrames = (stats?.totalFrames ?? 0) + window.frames;
  const totalSeconds = (stats?.totalSeconds ?? 0) + window.seconds;
  return {
    currentFps,
    averageFps: totalFrames / totalSeconds,
    lowestFps: Math.min(stats?.lowestFps ?? currentFps, currentFps),
    totalFrames,
    totalSeconds,
  };
}
