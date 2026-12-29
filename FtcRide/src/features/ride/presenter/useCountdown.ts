import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { COUNTDOWN_REFRESH_MS } from '../config/rideConfig';

/**
 * Seconds until a clock time. It is worked out from the clock every time, so
 * it stays correct after the app was in the background.
 */
export function useCountdown(endsAt: number | null): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (endsAt === null) {
      return undefined;
    }
    const refresh = () => setNow(Date.now());
    refresh();
    const timer = setInterval(refresh, COUNTDOWN_REFRESH_MS);
    const subscription = AppState.addEventListener('change', refresh);
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [endsAt]);

  return endsAt === null ? 0 : Math.max(endsAt - now, 0) / 1000;
}
