import { useEffect, useState } from 'react';
import { Keyboard } from 'react-native';

/** 0 while the keyboard is hidden. */
export function useKeyboardHeight(): number {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const subscriptions = [
      Keyboard.addListener('keyboardDidShow', event =>
        setHeight(event.endCoordinates.height),
      ),
      Keyboard.addListener('keyboardDidHide', () => setHeight(0)),
    ];
    return () => subscriptions.forEach(item => item.remove());
  }, []);
  return height;
}
