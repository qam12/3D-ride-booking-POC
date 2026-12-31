import React from 'react';
import { Image } from 'react-native';

const SOURCES = {
  arrow: require('../icons/icon_arrow.png'),
  chat: require('../icons/icon_chat.png'),
  chevron: require('../icons/icon_chevron.png'),
  close: require('../icons/icon_close.png'),
  layers: require('../icons/icon_layers.png'),
  pin: require('../icons/icon_pin.png'),
  phone: require('../icons/icon_phone.png'),
  search: require('../icons/icon_search.png'),
  star: require('../icons/icon_star.png'),
  starFull: require('../icons/icon_starfull.png'),
} as const;

export type IconName = keyof typeof SOURCES;

interface IconProps {
  readonly name: IconName;
  readonly size: number;
}

export function Icon({ name, size }: IconProps) {
  return <Image source={SOURCES[name]} style={{ width: size, height: size }} />;
}
