/** Light that is the same in every map style. */
export const LIGHTING = {
  sunDirection: [0.45, -1, -0.55] as [number, number, number],
  ambientSource: { uri: 'RNF_default_env_ibl.ktx' },
} as const;

/** Lets the booking screen appear before the heavy loading starts. */
export const LOAD_DELAY_MS = 400;

/** Filament never reports a failed model load, so the screen gives up here. */
export const MODEL_LOAD_TIMEOUT_MS = 45_000;

/** Frames drawn after a change before a still or hidden map is paused. */
export const FRAMES_BEFORE_PAUSE = 20;

export const MAP_FADE_MS = 450;
