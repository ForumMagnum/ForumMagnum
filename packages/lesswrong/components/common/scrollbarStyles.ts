import { defineStyles } from '@/components/hooks/defineStyles';

export const scrollbarStyles = defineStyles("Scrollbars", (theme: ThemeType) => ({
  pretty: {
    overflow: 'auto',
    '-ms-overflow-style': 'auto',  /* Internet Explorer 10+ */
    'scrollbar-width': 'thin',  /* Firefox */
    'scrollbar-color': `${theme.palette.greyAlpha(0.5)} transparent`,
    'scrollbar-gutter': 'auto',
    '&::-webkit-scrollbar': {
      background: 'transparent',
      width: '6px',
    },
    '&::-webkit-scrollbar-track': {
      background: 'transparent',
    },
    '&::-webkit-scrollbar-thumb': {
      background: `${theme.palette.greyAlpha(0.5)}`,
      border: '1px solid transparent',
      backgroundClip: 'padding-box',
      borderRadius: '5px',
    },
  },
}), { stylePriority: -1 });
