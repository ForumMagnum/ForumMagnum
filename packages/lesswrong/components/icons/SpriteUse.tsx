import React from 'react';
import sprites from './sprites.svg';

type SpriteName =
  "arrow" |
  "cross" |
  "tick" |
  "add-reaction" |
  "comment" |
  "triple-dot-vertical" |
  "triple-dot-horizontal" |
  "sprout" |
  "sparkle" |
  "community-globe" |
  "concepts" |
  "all-posts" |
  "book" |
  "compass" |
  "sticky" |
  "debate-outline" |
  "speaker-wave" |
  "thick-chevron-down" |
  "thick-chevron-right" |
  "question-mark" |
  "settings" |
  "visibility" |
  "visibility-off" |
  "search" |
  "link" |
  "access-time" |
  "quick-takes" |
  "sparkles" |
  "comment-outline" |
  "star" |
  "star-border" |
  "notifications" |
  "notifications-none";

export const SpriteUse = ({name}: {name: SpriteName}) => (
  <use href={`${sprites.src}#${name}`} />
);
