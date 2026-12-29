import { useMemo, useState } from 'react';
import type { MapStyleId } from '../config/mapStyles';
import { DEFAULT_MAP_STYLE } from '../config/mapStyles';

export type MapDimension = '2D' | '3D';

/** What the user picked in the layers menu. Kept until the app closes. */
export function useMapOptions() {
  const [styleId, setStyleId] = useState<MapStyleId>(DEFAULT_MAP_STYLE);
  const [dimension, setDimension] = useState<MapDimension>('3D');
  const [isMenuOpen, setMenuOpen] = useState(false);
  return useMemo(
    () => ({
      styleId,
      dimension,
      isMenuOpen,
      setStyleId,
      setDimension,
      toggleMenu: () => setMenuOpen(isOpen => !isOpen),
      closeMenu: () => setMenuOpen(false),
    }),
    [dimension, isMenuOpen, styleId],
  );
}

export type MapOptions = ReturnType<typeof useMapOptions>;
