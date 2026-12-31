const SECONDS_PER_MINUTE = 60;
const METERS_PER_KILOMETER = 1000;
const ROUND_TO_METERS = 10;

export function formatDistance(meters: number): string {
  const rounded =
    Math.ceil(Math.max(meters, 0) / ROUND_TO_METERS) * ROUND_TO_METERS;
  return rounded < METERS_PER_KILOMETER
    ? `${rounded} m`
    : formatKilometers(rounded);
}

export const formatKilometers = (meters: number) =>
  `${(meters / METERS_PER_KILOMETER).toFixed(1)} km`;

/** Whole minutes, never less than one. */
export function formatDuration(seconds: number): string {
  return `${Math.max(Math.ceil(seconds / SECONDS_PER_MINUTE), 1)} min`;
}

export function formatClock(seconds: number): string {
  const whole = Math.max(Math.ceil(seconds), 0);
  const rest = String(whole % SECONDS_PER_MINUTE).padStart(2, '0');
  return `${Math.floor(whole / SECONDS_PER_MINUTE)}:${rest}`;
}

export function formatFare(fare: number): string {
  return `PKR${String(fare).replace(/\B(?=(\d{3})+$)/g, ',')}`;
}
