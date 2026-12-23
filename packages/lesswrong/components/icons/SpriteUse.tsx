import React from 'react';
import sprites from './sprites.svg';

type SpriteName = "arrow"|"cross"|"tick"|"add-reaction"|"comment"|"triple-dot-vertical"|"triple-dot-horizontal";

export const SpriteUse = ({name}: {name: SpriteName}) => (
  <use href={`${sprites.src}#${name}`} />
);
