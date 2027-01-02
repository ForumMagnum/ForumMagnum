"use client";
import React, { useState } from 'react';
import classNames from 'classnames';
import chunk from 'lodash/chunk';
import uniq from 'lodash/uniq';
import AppsIcon from '@/lib/vendor/@material-ui/icons/src/Apps';
import ViewListIcon from '@/lib/vendor/@material-ui/icons/src/ViewList';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { breakpoints } from '@/lib/breakpoints';
import LWTooltip from '@/components/common/LWTooltip';
import {
  listPrimary, listEmotions, listViewSectionB, listViewSectionC, listViewSectionD,
  gridPrimary, gridEmotions, gridSectionB, gridSectionC, likelihoods,
} from '@/lib/voting/curatedReactionsList';
import { getNamesAttachedReactionsByName, type NamesAttachedReactionType } from '@/lib/voting/reactions';
import ReactionIcon from '../ReactionIcon';
import ReactionDescription from './ReactionDescription';

const styles = defineStyles("ReactPalettePreviewPage", (theme: ThemeType) => {
  const tint = (color: string, percent: number) => `color-mix(in srgb, ${color} ${percent}%, transparent)`;
  const shinyGradient = `linear-gradient(120deg, ${tint(theme.palette.primary.main, 16)}, ${tint(theme.palette.icon.yellow, 18)} 55%, ${tint(theme.palette.primary.main, 10)})`;
  return {
    root: {
      maxWidth: 1260,
      margin: "0 auto",
      padding: "50px 16px 120px",
      fontFamily: theme.typography.commentStyle.fontFamily,
      color: theme.palette.text.normal,
    },
    title: {
      ...theme.typography.postStyle,
      fontSize: "3rem",
      lineHeight: 1.1,
      margin: "0 0 16px",
    },
    intro: {
      ...theme.typography.postStyle,
      fontSize: "1.25rem",
      maxWidth: 720,
      margin: "0 0 40px",
    },
    options: {
      display: "flex",
      flexWrap: "wrap",
      alignItems: "flex-start",
      gap: "56px 40px",
    },
    option: {
      width: 374,
      maxWidth: "100%",
    },
    optionWide: {
      width: 600,
    },
    optionTitle: {
      ...theme.typography.postStyle,
      fontSize: "1.5rem",
      lineHeight: 1.2,
      margin: "0 0 6px",
    },
    optionDescription: {
      fontSize: 14,
      lineHeight: 1.45,
      minHeight: 82,
      margin: "0 0 12px",
      color: theme.palette.text.dim,
    },
    card: {
      display: "flex",
      background: theme.palette.background.pageActiveAreaBackground,
      boxShadow: theme.shadows[2],
      fontSize: "1.1rem",
      [breakpoints.down("xs")]: {
        flexWrap: "wrap",
      },
    },
    palette: {
      width: 374,
      maxWidth: "100%",
      padding: "12px 12px 8px",
      boxSizing: "border-box",
    },
    searchRow: {
      display: "flex",
      alignItems: "center",
    },
    searchBox: {
      border: theme.palette.border.faint,
      borderRadius: 3,
      width: "100%",
      padding: 4,
      background: theme.palette.panelBackground.default,
      "&:focus": {
        border: theme.palette.border.normal,
      },
    },
    viewButton: {
      cursor: "pointer",
      width: 18,
      height: 18,
      marginLeft: 6,
      color: theme.palette.grey[300],
    },
    viewButtonSelected: {
      color: theme.palette.grey[600],
    },
    newButton: {
      cursor: "pointer",
      display: "block",
      width: 20,
      height: 20,
      marginLeft: 6,
      color: theme.palette.icon.yellow,
      opacity: 0.65,
      "&:hover": {
        opacity: 1,
      },
    },
    newButtonSelected: {
      opacity: 1,
      borderRadius: 4,
      background: tint(theme.palette.icon.yellow, 22),
      boxShadow: `0 0 0 3px ${tint(theme.palette.icon.yellow, 22)}`,
    },
    scrollRegion: {
      maxHeight: 305,
      overflowY: "scroll",
      marginTop: 12,
    },
    scrollRegionExpanded: {
      maxHeight: "none",
    },
    showAll: {
      cursor: "pointer",
      textAlign: "center",
      fontSize: 13,
      paddingTop: 10,
      color: theme.palette.text.dim,
    },
    section: {
      display: "flex",
      flexWrap: "wrap",
      marginRight: 7,
      paddingBottom: 6,
      marginBottom: 6,
      borderBottom: theme.palette.border.faint,
      "&:last-child": {
        borderBottom: "none",
      },
    },
    shiny: {
      borderRadius: 6,
      border: `1px solid ${tint(theme.palette.icon.yellow, 45)}`,
      background: shinyGradient,
      padding: "8px 4px 6px",
      marginBottom: 12,
      "&:last-child": {
        borderBottom: `1px solid ${tint(theme.palette.icon.yellow, 45)}`,
      },
    },
    heading: {
      width: "100%",
      padding: "2px 4px 6px",
      fontSize: 13,
      fontWeight: 600,
      color: theme.palette.text.dim,
    },
    shinyHeading: {
      fontSize: 14,
      color: theme.palette.text.normal,
    },
    note: {
      fontWeight: 400,
      fontSize: 12,
      color: theme.palette.text.dim,
    },
    tabs: {
      display: "flex",
      marginTop: 10,
      borderBottom: theme.palette.border.faint,
    },
    tab: {
      cursor: "pointer",
      padding: "6px 10px",
      fontSize: 14,
      color: theme.palette.text.dim,
    },
    tabSelected: {
      color: theme.palette.text.normal,
      fontWeight: 600,
      boxShadow: `inset 0 -2px ${theme.palette.primary.main}`,
    },
    sidePanel: {
      flex: 1,
      minWidth: 0,
      padding: "12px 10px",
      background: shinyGradient,
      borderLeft: theme.palette.border.faint,
      [breakpoints.down("xs")]: {
        flex: "1 0 100%",
        borderLeft: "none",
      },
    },
    entry: {
      cursor: "pointer",
      width: 162,
      marginBottom: 1,
      display: "flex",
      alignItems: "center",
      "&:hover": {
        background: theme.palette.panelBackground.darken04,
      },
    },
    entryIcon: {
      padding: 3,
      margin: 1,
      flexShrink: 0,
    },
    entryLabel: {
      marginLeft: 10,
      whiteSpace: "pre-wrap",
    },
    entryLabelSmall: {
      fontSize: 11,
      lineHeight: 1.15,
    },
    iconButton: {
      cursor: "pointer",
      position: "relative",
      padding: 4,
      margin: 2,
      "&:hover": {
        background: theme.palette.panelBackground.darken04,
      },
    },
    selected: {
      background: theme.palette.panelBackground.darken10,
      borderRadius: 6,
    },
    newTag: {
      marginLeft: 6,
      padding: "0 4px",
      borderRadius: 3,
      fontSize: 10,
      fontWeight: 600,
      whiteSpace: "nowrap",
      verticalAlign: "middle",
      background: tint(theme.palette.icon.yellow, 28),
    },
    newDot: {
      position: "absolute",
      top: 1,
      right: 1,
      width: 6,
      height: 6,
      borderRadius: "50%",
      background: theme.palette.icon.yellow,
    },
    designHeading: {
      padding: "10px 4px 6px",
      fontSize: 13,
      fontWeight: 600,
      color: theme.palette.text.dim,
      "&:first-child": {
        paddingTop: 0,
      },
    },
    clickable: {
      cursor: "pointer",
      "&:hover": {
        background: theme.palette.panelBackground.darken04,
      },
    },
    tiles: {
      display: "grid",
      gap: 6,
      marginRight: 7,
    },
    tiles3: {
      gridTemplateColumns: "repeat(3, 1fr)",
    },
    tiles4: {
      gridTemplateColumns: "repeat(4, 1fr)",
    },
    tile: {
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: 6,
      height: "100%",
      boxSizing: "border-box",
      padding: "10px 4px 8px",
      border: theme.palette.border.faint,
      borderRadius: 6,
      textAlign: "center",
      fontSize: 12,
      lineHeight: 1.2,
    },
    tileGold: {
      borderColor: tint(theme.palette.icon.yellow, 50),
      background: tint(theme.palette.icon.yellow, 12),
    },
    chips: {
      display: "flex",
      flexWrap: "wrap",
      gap: 6,
      marginRight: 7,
    },
    chip: {
      display: "flex",
      alignItems: "center",
      gap: 6,
      padding: "3px 10px 3px 8px",
      border: theme.palette.border.faint,
      borderRadius: 16,
      fontSize: 13,
      lineHeight: 1.2,
    },
    joinedPair: {
      display: "flex",
      width: "100%",
      border: theme.palette.border.faint,
      borderRadius: 16,
      overflow: "hidden",
    },
    joinedHalf: {
      flex: "1 1 50%",
      minWidth: 0,
      "& + &": {
        borderLeft: theme.palette.border.faint,
      },
    },
    joinedChip: {
      border: "none",
      borderRadius: 0,
    },
    explained: {
      display: "flex",
      alignItems: "center",
      gap: 12,
      marginRight: 7,
      padding: "5px 4px",
      borderRadius: 4,
    },
    explainedName: {
      fontSize: 15,
      lineHeight: 1.25,
    },
    explainedDescription: {
      fontSize: 12,
      lineHeight: 1.3,
      color: theme.palette.text.dim,
    },
    night: {
      padding: "12px 4px 12px 10px",
      borderRadius: 6,
      color: theme.palette.text.alwaysWhite,
      backgroundColor: `color-mix(in srgb, ${theme.palette.text.alwaysBlack} 82%, ${theme.palette.primary.main})`,
      // A scattering of stars
      backgroundImage: [[12, 18, 1], [47, 61, 1], [83, 30, 1.5], [121, 84, 1], [33, 104, 1.5], [98, 126, 1], [138, 10, 1]]
        .map(([x, y, size]) => `radial-gradient(circle at ${x}px ${y}px, ${tint(theme.palette.text.alwaysWhite, 45)} ${size}px, transparent ${size + 0.5}px)`)
        .join(", "),
      backgroundSize: "150px 140px",
      "& img": {
        filter: "invert(1) !important",
      },
      "& $designHeading": {
        color: theme.palette.icon.yellow,
      },
      "& $entry:hover": {
        background: tint(theme.palette.text.alwaysWhite, 14),
      },
      "& $selected": {
        background: tint(theme.palette.icon.yellow, 40),
      },
    },
    entries: {
      display: "flex",
      flexWrap: "wrap",
    },
    newButtonPill: {
      cursor: "pointer",
      marginLeft: 8,
      padding: "3px 9px",
      borderRadius: 12,
      fontSize: 12,
      fontWeight: 600,
      background: tint(theme.palette.icon.yellow, 30),
    },
    newButtonPillSelected: {
      background: theme.palette.icon.yellow,
      color: theme.palette.text.alwaysBlack,
    },
    tooltip: {
      display: "flex",
      alignItems: "center",
      paddingRight: 8,
    },
    tooltipIcon: {
      marginRight: 12,
      padding: 8,
      minWidth: 55,
      "& img": {
        "--reaction-opacity": "1 !important",
      },
    },
    tooltipLabel: {
      fontSize: 15,
    },
    empty: {
      padding: "12px 4px",
      fontSize: 14,
      color: theme.palette.text.dim,
    },
  };
});

type View = "list"|"grid";

const confidentReacts = ["write-a-post", "big-if-true", "helpful", "galaxy-brained", "failing-to-parse", "forgiven"];

const worthTryingReacts = [
  "yes", "no", "good-paraphrase", "bad-paraphrase", "steelman", "strawman-scarecrow", "honorable", "dishonorable",
  "respect", "good-work", "misleading", "misquote", "positive-sum-trade", "not-responding-open-to-bids", "destroyed-by-truth",
];

const unsureReacts = ["what", "shoggoth", "bayes-point", "sad-rat-dab"];

const newReacts = [...confidentReacts, ...worthTryingReacts, ...unsureReacts];

const virtueReacts = [
  "virtue-curiosity-k", "virtue-relinquishment-a", "virtue-lightness-a", "virtue-evenness-b", "virtue-argument-foils", "virtue-empiricism-a",
  "virtue-simplicity-a", "virtue-humility-g", "virtue-perfectionism-a", "virtue-precision-crosshair", "virtue-scholarship-a", "virtue-void-g",
];

const isNew = (name: string) => newReacts.includes(name) || virtueReacts.includes(name);
const withoutNew = (names: string[]) => names.filter(name => !isNew(name));

/** Dropped from the layouts that mix the new reacts in with the old ones, to make room */
const removedReacts = ["bet", "nitpick", "oops", "coveredAlready2", "offtopic"];

type PaletteSection = {
  names: string[],
  /** Always show icons without names, even in the list view */
  iconsOnly?: boolean,
  /** Always show names, even in the grid view */
  alwaysNamed?: boolean,
  heading?: string,
  note?: string,
  shiny?: boolean,
};

type SectionsByView = (view: View) => PaletteSection[];

/** The palette as it is on the live site, without any new reacts. */
const currentPalette = (view: View): { top: PaletteSection[], rest: PaletteSection[] } => view === "list"
  ? {
    top: [{ names: listPrimary, iconsOnly: true }],
    rest: [
      { names: withoutNew(listViewSectionB) },
      { names: listViewSectionC },
      { names: listViewSectionD },
      { names: [...likelihoods, ...listEmotions], iconsOnly: true },
    ],
  }
  : {
    top: [{ names: [...gridPrimary, ...gridEmotions] }],
    rest: [{ names: gridSectionB }, { names: withoutNew(gridSectionC) }, { names: likelihoods }],
  };

const withSectionsAfterTop = (...added: PaletteSection[]): SectionsByView => view => {
  const { top, rest } = currentPalette(view);
  return [...top, ...added, ...rest];
};

const unchanged: SectionsByView = view => {
  const { top, rest } = currentPalette(view);
  return [...top, ...rest];
};

const withoutRemoved = (sections: PaletteSection[]) => sections.map(section => ({
  ...section,
  names: section.names.filter(name => !removedReacts.includes(name)),
}));

/** Reacts whose icons make sense without a name, shown as a second row of icons */
const selfExplanatoryReacts = ["yes", "no", "heart", "thanks", "goodpoint", "respect", "paperclip"];

const mixedIn: SectionsByView = () => withoutRemoved([
  { names: [...listPrimary, ...selfExplanatoryReacts], iconsOnly: true },
  { names: [
    "changemind", "changed-mind-on-point", "helpful", "good-work", "beautiful", "forgiven", "why", "resolved", "hat", "not-responding-open-to-bids", "write-a-post", "typo",
  ] },
  { names: [
    "strong-argument", "weak-argument", "crux", "notacrux", "hitsTheMark", "miss", "good-paraphrase", "bad-paraphrase", "steelman", "strawman-scarecrow",
    "strawman", "misleading", "misquote", "addc", "bayes-point", "positive-sum-trade", "big-if-true", "galaxy-brained",
    "llm-smell", "bowels", "moloch", "shoggoth", "destroyed-by-truth", "sad-rat-dab",
  ] },
  { names: [
    "clear", "muddled", "failing-to-parse", "what", "scholarship", "facilitation", "concrete", "examples", "scout", "soldier",
    "honorable", "dishonorable", "unnecessarily-combative", "sneer",
  ] },
  { names: [...likelihoods, ...listEmotions], iconsOnly: true },
]);

const mainWithoutNew: SectionsByView = () => [
  { names: [...listPrimary, ...withoutNew(selfExplanatoryReacts)], iconsOnly: true },
  { names: ["changemind", "changed-mind-on-point", "beautiful", "typo", "why", "resolved", "hat", "addc"] },
  { names: ["strong-argument", "weak-argument", "crux", "notacrux", "hitsTheMark", "miss", "strawman", "llm-smell", "moloch", "bowels"] },
  { names: ["clear", "muddled", "scholarship", "facilitation", "concrete", "examples", "scout", "soldier", "unnecessarily-combative", "sneer"] },
  ...withoutRemoved([{ names: [...likelihoods, ...listEmotions], iconsOnly: true }]),
];

const allNew: SectionsByView = () => [
  { heading: "New reacts", names: confidentReacts },
  { heading: "Pairs", names: ["good-paraphrase", "bad-paraphrase", "steelman", "strawman-scarecrow", "honorable", "dishonorable", "yes", "no"] },
  { heading: "More", names: [
    "respect", "good-work", "misleading", "misquote", "bayes-point", "positive-sum-trade",
    "not-responding-open-to-bids", "destroyed-by-truth", "what", "shoggoth", "sad-rat-dab",
  ] },
  { heading: "The twelve virtues", names: virtueReacts },
];

const [newFavorites, newPairs, newOthers, newVirtues] = allNew("list");

type NewPaletteDesign = "tiles"|"chips"|"explained"|"night"|"frontPage";

type NewButtonIcon = "sparkles"|"word"|"flask"|"moon"|"burst";

const byMeaning: SectionsByView = view => [
  ...currentPalette(view).top,
  { heading: "Warm words", names: ["thanks", "helpful", "heart", "goodpoint", "good-work", "respect", "beautiful", "forgiven", "honorable", "facilitation", "scholarship", "scout"] },
  { heading: "Answers and updates", names: ["yes", "no", "changemind", "changed-mind-on-point", "resolved", "coveredAlready2", "addc", "bet", "bayes-point", "positive-sum-trade"] },
  { heading: "The argument", names: ["strong-argument", "weak-argument", "crux", "notacrux", "hitsTheMark", "miss", "steelman", "strawman-scarecrow", "good-paraphrase", "bad-paraphrase", "strawman", "big-if-true"] },
  { heading: "The writing", names: ["clear", "muddled", "concrete", "examples", "failing-to-parse", "why", "typo", "misquote", "write-a-post", "llm-smell"] },
  { heading: "Complaints", names: ["misleading", "dishonorable", "nitpick", "offtopic", "unnecessarily-combative", "sneer", "soldier"] },
  { heading: "Leaving the conversation", names: ["hat", "not-responding-open-to-bids"] },
  { heading: "Lore and nonsense", names: ["moloch", "paperclip", "shoggoth", "galaxy-brained", "destroyed-by-truth", "bowels", "what", "sad-rat-dab"] },
  { heading: "The twelve virtues", names: virtueReacts },
  { heading: "How likely?", names: likelihoods, iconsOnly: true },
  ...(view === "list" ? [{ heading: "Feelings", names: listEmotions, iconsOnly: true }] : []),
];

type PaletteTab = { label: string, sections: SectionsByView, markNew?: boolean };

type PaletteOption = {
  /** Stays the same when other options are removed, so that it can be used to refer to this one */
  number: number|string,
  title: string,
  description: string,
  sections?: SectionsByView,
  tabs?: PaletteTab[],
  sidePanel?: PaletteSection[],
  /** Opened with a third icon, beside the ones for the list and grid views. Always shows names. */
  newPalette?: SectionsByView,
  /** How `newPalette` looks. If given, the palette starts out open on the new reacts. */
  newDesign?: NewPaletteDesign,
  newButtonIcon?: NewButtonIcon,
  markNew?: boolean,
};

const shinyHeading = "✨ Shiny new experimental reacts!";

const paletteOptions: PaletteOption[] = [
  {
    number: "12A",
    title: "Tiles",
    description: "Every react is a big tile with its name underneath, like an app launcher. The icons get the most attention, and your favourites are gold. Takes the most scrolling after C.",
    sections: mainWithoutNew,
    newPalette: allNew,
    newDesign: "tiles",
    newButtonIcon: "sparkles",
  },
  {
    number: "12B",
    title: "Chips",
    description: "Small rounded buttons that pack tightly together, with each pair joined into one. You see the most at once, but it is harder to scan. The button is the word \"New\".",
    sections: mainWithoutNew,
    newPalette: allNew,
    newDesign: "chips",
    newButtonIcon: "word",
  },
  {
    number: "12C",
    title: "With explanations",
    description: "One react per line, with its meaning underneath, so nobody has to hover. Best for learning them, and on phones. The button is a flask, for \"experimental\".",
    sections: mainWithoutNew,
    newPalette: allNew,
    newDesign: "explained",
    newButtonIcon: "flask",
  },
  {
    number: "12D",
    title: "Night sky",
    description: "White icons and gold headings on a dark, starry background. Clearly a different place from the usual palette. The button is a moon.",
    sections: mainWithoutNew,
    newPalette: allNew,
    newDesign: "night",
    newButtonIcon: "moon",
  },
  {
    number: "12E",
    title: "Front page",
    description: "Your favourites are big gold tiles, pairs are joined up, the rest is a plain list, and the virtues are small tiles. The button is a starburst.",
    sections: mainWithoutNew,
    newPalette: allNew,
    newDesign: "frontPage",
    newButtonIcon: "burst",
  },
  {
    number: 12,
    title: "A new palette for the new reacts",
    description: "Click the sparkles beside the list and grid icons to see every new react, with the ones you're most confident in first. The list and grid have only the old ones, without the five you cut.",
    sections: mainWithoutNew,
    newPalette: allNew,
  },
  {
    number: 1,
    title: "Shiny section, icons only",
    description: "A bright box near the top with every new react in three rows. Hover for names. Easy to find, and the usual reacts stay just below it.",
    sections: withSectionsAfterTop({ heading: shinyHeading, names: newReacts, iconsOnly: true, shiny: true }),
  },
  {
    number: 2,
    title: "Shiny section, with names",
    description: "The same box, but you can read what each react means without hovering. It fills the palette, so the usual reacts need a scroll.",
    sections: withSectionsAfterTop({ heading: shinyHeading, names: newReacts, alwaysNamed: true, shiny: true }),
  },
  {
    number: 4,
    title: "Tabs",
    description: "The usual palette is untouched on the first tab. New reacts and the virtues each get a tab of their own, with plenty of room.",
    tabs: [
      { label: "Usual", sections: unchanged },
      { label: "✨ New", sections: () => [{ names: newReacts }] },
      { label: "Virtues", sections: () => [{ names: virtueReacts }] },
    ],
  },
  {
    number: 6,
    title: "New shelf and weird shelf",
    description: "The ones you believe in are presented as simply new. The four odd ones sit at the bottom, where being odd is the point.",
    sections: view => [
      ...withSectionsAfterTop({ heading: "New", names: [...confidentReacts, ...worthTryingReacts] })(view),
      { heading: "🧪 Experimental", note: "These may vanish without warning.", names: unsureReacts, alwaysNamed: true, shiny: true },
    ],
  },
  {
    number: 7,
    title: "Mixed in, tagged as new",
    description: "A second row of icons holds the reacts that need no explaining. Other new reacts sit beside their relatives, with a small tag. Five old ones are gone.",
    sections: mixedIn,
    markNew: true,
  },
  {
    number: 8,
    title: "Whole palette under headings",
    description: "Sort every react, old and new, by what you would use it for. The biggest change, and the only one that makes the palette easier to scan.",
    sections: byMeaning,
    markNew: true,
  },
  {
    number: 9,
    title: "Virtues as their own section",
    description: "The shiny box for the new reacts, plus the twelve virtues by name further down. This can be added to any other option.",
    sections: view => [
      ...withSectionsAfterTop({ heading: shinyHeading, names: newReacts, iconsOnly: true, shiny: true })(view),
      { heading: "Commend a virtue", names: virtueReacts, alwaysNamed: true },
    ],
  },
  {
    number: 10,
    title: "Side panel",
    description: "The usual palette stays exactly as it is, and the new reacts sit in a bright panel beside it. Nothing is hidden or pushed down, but on a phone the panel has to go underneath.",
    sections: unchanged,
    sidePanel: [{ heading: shinyHeading, names: newReacts, iconsOnly: true }, { heading: "The twelve virtues", names: virtueReacts, iconsOnly: true }],
  },
  {
    number: 11,
    title: "Tabs, with the new ones mixed in (4 + 7)",
    description: "The first tab is option 7, with new reacts beside their relatives and five old ones gone. The other tabs gather the new reacts and the virtues, so they're easy to browse.",
    tabs: [
      { label: "Main", sections: mixedIn, markNew: true },
      { label: "✨ New", sections: () => [{ names: newReacts }] },
      { label: "Virtues", sections: () => [{ names: virtueReacts }] },
    ],
  },
];

const newButtonPaths: Record<Exclude<NewButtonIcon, "word">, string> = {
  sparkles: "M9.5 4C10.3 9.6 11.9 11.2 17.5 12 11.9 12.8 10.3 14.4 9.5 20 8.7 14.4 7.1 12.8 1.5 12 7.1 11.2 8.7 9.6 9.5 4zM18.5 1.5C18.9 4.3 19.7 5.1 22.5 5.5 19.7 5.9 18.9 6.7 18.5 9.5 18.1 6.7 17.3 5.9 14.5 5.5 17.3 5.1 18.1 4.3 18.5 1.5zM19 15.5C19.3 17.6 19.9 18.2 22 18.5 19.9 18.8 19.3 19.4 19 21.5 18.7 19.4 18.1 18.8 16 18.5 18.1 18.2 18.7 17.6 19 15.5z",
  flask: "M8 2H16V4H15V9L21 19.2A1.9 1.9 0 0 1 19.4 22H4.6A1.9 1.9 0 0 1 3 19.2L9 9V4H8zM11 4V9.6L8.4 14H15.6L13 9.6V4z",
  moon: "M10 2.5A9.8 9.8 0 1 0 21.5 14 8 8 0 0 1 10 2.5zM18 2C18.4 4.9 19.1 5.6 22 6 19.1 6.4 18.4 7.1 18 10 17.6 7.1 16.9 6.4 14 6 16.9 5.6 17.6 4.9 18 2z",
  burst: "M12 1L14.3 5.2 18.5 2.9 18.4 7.7 23 8.6 19.6 12 23 15.4 18.4 16.3 18.5 21.1 14.3 18.8 12 23 9.7 18.8 5.5 21.1 5.6 16.3 1 15.4 4.4 12 1 8.6 5.6 7.7 5.5 2.9 9.7 5.2z",
};

const NewPaletteButton = ({icon, selected, onClick}: {
  icon: NewButtonIcon,
  selected: boolean,
  onClick: () => void,
}) => {
  const classes = useStyles(styles);
  if (icon === "word") {
    return <span className={classNames(classes.newButtonPill, selected && classes.newButtonPillSelected)} onClick={onClick}>New</span>
  }
  return <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    fillRule="evenodd"
    className={classNames(classes.newButton, selected && classes.newButtonSelected)}
    onClick={onClick}
  >
    <path d={newButtonPaths[icon]}/>
  </svg>
}

const getVirtueShortLabel = (label: string) => label.replace(/^Virtue of (the )?/, (_match, the) => the ? "The " : "");

/** The virtues are always under a heading saying so, so their labels don't need to repeat it */
const getPaletteLabel = (name: string) => {
  const { label } = getNamesAttachedReactionsByName(name);
  return virtueReacts.includes(name) ? getVirtueShortLabel(label) : label;
}

const ReactTooltip = ({reaction}: { reaction: NamesAttachedReactionType }) => {
  const classes = useStyles(styles);
  return <div className={classes.tooltip}>
    <div className={classes.tooltipIcon}>
      <ReactionIcon inverted react={reaction.name} size={40}/>
    </div>
    <div>
      <span className={classes.tooltipLabel}>{reaction.label}</span>
      <ReactionDescription reaction={reaction}/>
    </div>
  </div>
}

const PaletteReact = ({name, named, markNew, selected, onToggle, tooltipSide}: {
  name: string,
  named: boolean,
  markNew: boolean,
  selected: boolean,
  onToggle: (name: string) => void,
  tooltipSide: "left"|"right",
}) => {
  const classes = useStyles(styles);
  const reaction = getNamesAttachedReactionsByName(name);
  const tooltip = <ReactTooltip reaction={reaction}/>;
  const showNew = markNew && isNew(name);

  if (!named) {
    return <LWTooltip title={tooltip}>
      <div className={classNames(classes.iconButton, selected && classes.selected)} onClick={() => onToggle(name)}>
        <ReactionIcon react={name} size={24}/>
        {showNew && <span className={classes.newDot}/>}
      </div>
    </LWTooltip>
  }

  const label = getPaletteLabel(name);
  return <LWTooltip title={tooltip} placement={tooltipSide}>
    <div className={classes.entry} onClick={() => onToggle(name)}>
      <span className={classNames(classes.entryIcon, selected && classes.selected)}>
        <ReactionIcon react={name} size={22}/>
      </span>
      <span className={classNames(classes.entryLabel, label.length > 32 && classes.entryLabelSmall)}>
        {label}
        {showNew && <span className={classes.newTag}>new</span>}
      </span>
    </div>
  </LWTooltip>
}

const matchesSearch = (name: string, searchText: string) => {
  const search = searchText.trim().toLowerCase();
  const { label, searchTerms = [] } = getNamesAttachedReactionsByName(name);
  return [name, label, ...searchTerms].some(term => term.toLowerCase().startsWith(search));
}

const PaletteSectionView = ({section, view, searchText, markNew, selected, onToggle}: {
  section: PaletteSection,
  view: View,
  searchText: string,
  markNew: boolean,
  selected: string[],
  onToggle: (name: string) => void,
}) => {
  const classes = useStyles(styles);
  const { heading, note, shiny } = section;
  const names = section.names.filter(name => matchesSearch(name, searchText));
  const named = !!section.alwaysNamed || (view === "list" && !section.iconsOnly);
  if (!names.length) return null;

  return <div className={classNames(classes.section, shiny && classes.shiny)}>
    {heading && <div className={classNames(classes.heading, shiny && classes.shinyHeading)}>
      {heading}
      {note && <div className={classes.note}>{note}</div>}
    </div>}
    {names.map((name, i) => <PaletteReact
      key={name}
      name={name}
      named={named}
      markNew={markNew}
      selected={selected.includes(name)}
      onToggle={onToggle}
      tooltipSide={i%2 === 0 ? "left" : "right"}
    />)}
  </div>
}

type DesignProps = { selected: string[], onToggle: (name: string) => void };

const TileGrid = ({names, columns, gold=false, iconSize=32, selected, onToggle}: DesignProps & {
  names: string[],
  columns: 3|4,
  gold?: boolean,
  iconSize?: number,
}) => {
  const classes = useStyles(styles);
  return <div className={classNames(classes.tiles, columns === 3 ? classes.tiles3 : classes.tiles4)}>
    {names.map(name => <LWTooltip key={name} title={<ReactTooltip reaction={getNamesAttachedReactionsByName(name)}/>}>
      <div
        className={classNames(classes.clickable, classes.tile, gold && classes.tileGold, selected.includes(name) && classes.selected)}
        onClick={() => onToggle(name)}
      >
        <ReactionIcon react={name} size={iconSize}/>
        {getPaletteLabel(name)}
      </div>
    </LWTooltip>)}
  </div>
}

const Chip = ({name, joined=false, selected, onToggle}: DesignProps & { name: string, joined?: boolean }) => {
  const classes = useStyles(styles);
  return <LWTooltip title={<ReactTooltip reaction={getNamesAttachedReactionsByName(name)}/>}>
    <div
      className={classNames(classes.clickable, classes.chip, joined && classes.joinedChip, selected.includes(name) && classes.selected)}
      onClick={() => onToggle(name)}
    >
      <ReactionIcon react={name} size={18}/>
      {getPaletteLabel(name)}
    </div>
  </LWTooltip>
}

const ChipList = ({names, ...props}: DesignProps & { names: string[] }) => {
  const classes = useStyles(styles);
  return <div className={classes.chips}>
    {names.map(name => <Chip key={name} name={name} {...props}/>)}
  </div>
}

const JoinedPairs = ({names, ...props}: DesignProps & { names: string[] }) => {
  const classes = useStyles(styles);
  return <div className={classes.chips}>
    {chunk(names, 2).map(pair => <div key={pair[0]} className={classes.joinedPair}>
      {pair.map(name => <div key={name} className={classes.joinedHalf}><Chip name={name} joined {...props}/></div>)}
    </div>)}
  </div>
}

const EntryList = ({names, selected, onToggle}: DesignProps & { names: string[] }) => {
  const classes = useStyles(styles);
  return <div className={classes.entries}>
    {names.map((name, i) => <PaletteReact
      key={name}
      name={name}
      named
      markNew={false}
      selected={selected.includes(name)}
      onToggle={onToggle}
      tooltipSide={i%2 === 0 ? "left" : "right"}
    />)}
  </div>
}

const ExplainedList = ({names, selected, onToggle}: DesignProps & { names: string[] }) => {
  const classes = useStyles(styles);
  return <>
    {names.map(name => <div
      key={name}
      className={classNames(classes.clickable, classes.explained, selected.includes(name) && classes.selected)}
      onClick={() => onToggle(name)}
    >
      <ReactionIcon react={name} size={28}/>
      <div>
        <div className={classes.explainedName}>{getPaletteLabel(name)}</div>
        <ReactionDescription reaction={getNamesAttachedReactionsByName(name)} className={classes.explainedDescription}/>
      </div>
    </div>)}
  </>
}

const NewPaletteDesignView = ({design, ...props}: DesignProps & { design: NewPaletteDesign }) => {
  const classes = useStyles(styles);
  const heading = (section: PaletteSection) => <div className={classes.designHeading}>{section.heading}</div>;
  const allSections = [newFavorites, newPairs, newOthers, newVirtues];

  switch (design) {
    case "tiles":
      return <div>
        {heading(newFavorites)}<TileGrid names={newFavorites.names} columns={3} gold {...props}/>
        {heading(newPairs)}<TileGrid names={newPairs.names} columns={4} {...props}/>
        {heading(newOthers)}<TileGrid names={newOthers.names} columns={3} {...props}/>
        {heading(newVirtues)}<TileGrid names={newVirtues.names} columns={4} {...props}/>
      </div>
    case "chips":
      return <div>
        {allSections.map(section => <React.Fragment key={section.heading}>
          {heading(section)}
          {section === newPairs ? <JoinedPairs names={section.names} {...props}/> : <ChipList names={section.names} {...props}/>}
        </React.Fragment>)}
      </div>
    case "explained":
      return <div>
        {allSections.map(section => <React.Fragment key={section.heading}>
          {heading(section)}<ExplainedList names={section.names} {...props}/>
        </React.Fragment>)}
      </div>
    case "night":
      return <div className={classes.night}>
        {allSections.map(section => <React.Fragment key={section.heading}>
          {heading(section)}<EntryList names={section.names} {...props}/>
        </React.Fragment>)}
      </div>
    case "frontPage":
      return <div>
        {heading(newFavorites)}<TileGrid names={newFavorites.names} columns={3} gold iconSize={36} {...props}/>
        {heading(newPairs)}<JoinedPairs names={newPairs.names} {...props}/>
        {heading(newOthers)}<EntryList names={newOthers.names} {...props}/>
        {heading(newVirtues)}<TileGrid names={newVirtues.names} columns={4} iconSize={22} {...props}/>
      </div>
  }
}

const PaletteOptionView = ({option}: { option: PaletteOption }) => {
  const classes = useStyles(styles);
  const [mainView, setMainView] = useState<View>("list");
  const [showNewPalette, setShowNewPalette] = useState(!!option.newDesign);
  const [searchText, setSearchText] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [tabIndex, setTabIndex] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const { number, title, description, tabs, sidePanel, newPalette, newDesign, newButtonIcon = "sparkles" } = option;
  const view = showNewPalette ? "list" : mainView;

  const changeView = (newView: View) => {
    setMainView(newView);
    setShowNewPalette(false);
  };

  const currentTab = showNewPalette ? { sections: newPalette, markNew: false } : tabs?.[tabIndex] ?? option;
  const markNew = !!currentTab.markNew;
  // Searching looks through every tab, listing a react only once if it's in several
  const searchedTabs = tabs ?? (newPalette && [option, { sections: newPalette }]);
  const sections = (searchedTabs && searchText)
    ? [{ names: uniq(searchedTabs.flatMap(tab => tab.sections?.(view) ?? []).flatMap(section => section.names)) }]
    : currentTab.sections?.(view) ?? [];
  const hasResults = sections.some(({names}) => names.some(name => matchesSearch(name, searchText)));

  const toggle = (name: string) => setSelected(selected.includes(name) ? selected.filter(n => n !== name) : [...selected, name]);

  const renderSections = (sectionsToRender: PaletteSection[]) => sectionsToRender.map((section, i) => <PaletteSectionView
    key={`${showNewPalette}-${tabIndex}-${i}`}
    section={section}
    view={view}
    searchText={searchText}
    markNew={markNew}
    selected={selected}
    onToggle={toggle}
  />);

  return <div className={classNames(classes.option, sidePanel && classes.optionWide)} id={`option-${number}`}>
    <h2 className={classes.optionTitle}>{number}. {title}</h2>
    <p className={classes.optionDescription}>{description}</p>
    <div className={classes.card}>
      <div className={classes.palette}>
        <div className={classes.searchRow}>
          <input
            type="text"
            className={classes.searchBox}
            value={searchText}
            placeholder="Search"
            onChange={ev => setSearchText(ev.currentTarget.value)}
          />
          <LWTooltip title="Switch to list view">
            <ViewListIcon className={classNames(classes.viewButton, !showNewPalette && view === "list" && classes.viewButtonSelected)} onClick={() => changeView("list")}/>
          </LWTooltip>
          <LWTooltip title="Switch to grid view">
            <AppsIcon className={classNames(classes.viewButton, !showNewPalette && view === "grid" && classes.viewButtonSelected)} onClick={() => changeView("grid")}/>
          </LWTooltip>
          {newPalette && <LWTooltip title="New reacts">
            <NewPaletteButton icon={newButtonIcon} selected={showNewPalette} onClick={() => setShowNewPalette(true)}/>
          </LWTooltip>}
        </div>
        {tabs && <div className={classes.tabs}>
          {tabs.map(({label}, i) => <div
            key={label}
            className={classNames(classes.tab, i === tabIndex && classes.tabSelected)}
            onClick={() => setTabIndex(i)}
          >
            {label}
          </div>)}
        </div>}
        <div className={classNames(classes.scrollRegion, showAll && classes.scrollRegionExpanded)}>
          {newDesign && showNewPalette && !searchText
            ? <NewPaletteDesignView design={newDesign} selected={selected} onToggle={toggle}/>
            : renderSections(sections)}
          {!hasResults && <div className={classes.empty}>No reacts found</div>}
        </div>
        <div className={classes.showAll} onClick={() => setShowAll(!showAll)}>
          {showAll ? "Show Fewer" : "Show All"}
        </div>
      </div>
      {sidePanel && <div className={classes.sidePanel}>
        {renderSections(sidePanel)}
      </div>}
    </div>
  </div>
}

/**
 * Working mock-ups of ways to add the new reacts to the react palette. Nothing
 * is saved, so it can be used while logged out.
 *
 * TODO: This page is for choosing a layout. Delete it (and its route) before
 * merging this branch.
 */
const ReactPalettePreviewPage = () => {
  const classes = useStyles(styles);
  return <div className={classes.root}>
    <h1 className={classes.title}>New reacts in the palette</h1>
    <p className={classes.intro}>
      Ways to add the new reacts. Each palette works: scroll, search, hover, click a react, or switch between list and grid. Nothing is saved.
    </p>
    <div className={classes.options}>
      {paletteOptions.map(option => <PaletteOptionView key={option.number} option={option}/>)}
    </div>
  </div>
}

export default ReactPalettePreviewPage;
