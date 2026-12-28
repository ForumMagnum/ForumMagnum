import { lazyDecorator } from './lazyDecorator';

export const BlockWithAlignableContentsWrapper = lazyDecorator(
  typeof window === 'undefined'
    ? null
    : () => import('@lexical/react/LexicalBlockWithAlignableContents').then((m) => ({ default: m.BlockWithAlignableContents })),
);
