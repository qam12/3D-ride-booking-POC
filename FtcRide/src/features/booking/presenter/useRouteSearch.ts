import { useCallback, useMemo, useState } from 'react';
import type { RouteId } from '../../../model/routes/routes.data';
import type { PlaceMatch, RouteEnd } from '../../../model/routes/search';
import { hasWords, searchPlaces } from '../../../model/routes/search';

export interface RouteSearch {
  readonly isOpen: boolean;
  /** The input being typed in, if any. */
  readonly activeEnd: RouteEnd | null;
  readonly text: string;
  readonly isSearching: boolean;
  readonly matches: readonly PlaceMatch[];
  readonly open: () => void;
  readonly close: () => void;
  /** Starts typing in an input, which empties it. */
  readonly edit: (end: RouteEnd) => void;
  readonly setText: (text: string) => void;
  readonly choose: (routeId: RouteId) => void;
  readonly chooseFirst: () => void;
}

/** The state of the "Where to?" panel. Everything is found on the phone. */
export function useRouteSearch(
  onChoose: (routeId: RouteId) => void,
): RouteSearch {
  const [isOpen, setOpen] = useState(false);
  const [activeEnd, setActiveEnd] = useState<RouteEnd | null>(null);
  const [text, setText] = useState('');
  const matches = useMemo(
    () => (activeEnd ? searchPlaces(activeEnd, text) : []),
    [activeEnd, text],
  );

  const open = useCallback(() => setOpen(true), []);
  const close = useCallback(() => {
    setOpen(false);
    setActiveEnd(null);
    setText('');
  }, []);
  const edit = useCallback((end: RouteEnd) => {
    setActiveEnd(end);
    setText('');
  }, []);
  const choose = useCallback(
    (routeId: RouteId) => {
      onChoose(routeId);
      close();
    },
    [close, onChoose],
  );
  const chooseFirst = useCallback(() => {
    if (matches.length > 0) {
      choose(matches[0].routeId);
    }
  }, [choose, matches]);

  return {
    isOpen,
    activeEnd,
    text,
    isSearching: hasWords(text),
    matches,
    open,
    close,
    edit,
    setText,
    choose,
    chooseFirst,
  };
}
