import classNames from 'classnames';
import { defineStyles, safeForDarkMode } from '@/components/hooks/defineStyles';

// Shared by the components of the research UI. The name has to sort after
// "ContentStyles", because chatProse overrides those styles.
export const researchSharedStyles = defineStyles("ResearchShared", () => ({
  chatProse: {
    marginTop: 0,
    marginBottom: 0,
    '& p': {
      marginTop: 0,
      marginBottom: '0.55em',
    },
    '& p:last-child, & ul:last-child, & ol:last-child, & blockquote:last-child, & pre:last-child': {
      marginBottom: 0,
    },
    '& ul, & ol': {
      marginTop: 0,
      marginBottom: '0.55em',
    },
    '& li, & blockquote': {
      fontSize: 'inherit',
      lineHeight: 'inherit',
      fontFamily: 'inherit',
    },
    '& h1, & h2, & h3, & h4, & h5, & h6': {
      fontSize: '1.1em',
      lineHeight: 1.4,
      margin: '0.8em 0 0.4em',
      fontWeight: 600,
      fontFamily: 'inherit',
      color: 'inherit',
    },
  },
}), { stylePriority: -1 });

export const RESEARCH_SCROLLBARS_CLASSES = "scrollbar-thin [scrollbar-color:light-dark(rgba(68,52,36,0.18),rgba(246,238,226,0.18))_transparent] [&::-webkit-scrollbar]:size-[9px] [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:border-2 [&::-webkit-scrollbar-thumb]:border-transparent [&::-webkit-scrollbar-thumb]:bg-research-warm/16 [&::-webkit-scrollbar-thumb]:bg-clip-padding hover:[&::-webkit-scrollbar-thumb]:bg-research-warm/26 [&::-webkit-scrollbar-track]:bg-transparent";
export const RESEARCH_EYEBROW_CLASSES = "font-research-mono text-[11px] font-semibold tracking-[0.08em] text-dim uppercase";

export const RESEARCH_TEXT_INPUT_CLASSES = classNames(
  "box-border w-full rounded-[10px] border border-research-warm/10 bg-research-input-background px-[13px] py-2.5 font-research-sans text-[14px] leading-[1.4] text-primary transition-[border-color,box-shadow,background-color] duration-120 ease-standard outline-none [corner-shape:squircle] placeholder:text-research-warm/32 hover:border-research-warm/20 disabled:cursor-not-allowed disabled:bg-research-warm/4 disabled:text-dim",
  // Global styles zero out input borders on focus; restate the full border
  // (plus a soft sage focus ring) or the edge disappears.
  "focus:border-primary-main",
  safeForDarkMode("focus:shadow-[0_0_0_3px_rgba(95,155,101,0.16)]"),
);

export const RESEARCH_PRIMARY_BUTTON_CLASSES = "inline-flex cursor-pointer appearance-none items-center justify-center gap-1.5 rounded-[10px] border-none bg-primary-main px-4 py-2 font-research-sans text-[13px] leading-[1.2] font-semibold whitespace-nowrap text-primary-contrast-text shadow-[0_1px_2px_light-dark(rgba(68,52,36,0.12),rgba(246,238,226,0.12))] transition-[background-color,box-shadow,transform,translate,rotate,scale] duration-120 ease-standard [corner-shape:squircle] hover:bg-primary-dark active:translate-y-[0.5px] disabled:cursor-not-allowed disabled:bg-research-warm/10 disabled:text-dim disabled:shadow-none";
export const RESEARCH_COMPACT_ROW_CLASSES = "box-border flex min-h-[26px] w-full items-center gap-[7px] overflow-hidden rounded-[8px] border-none bg-transparent px-2 py-[3px] text-left font-research-sans text-[13px] leading-[1.3] whitespace-nowrap text-primary transition-[background-color,color] duration-120 ease-standard";
