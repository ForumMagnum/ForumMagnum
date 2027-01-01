"use client";
import React, { useMemo, useRef } from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { breakpoints } from '@/lib/breakpoints';
import type { ContentItemBodyImperative } from '@/components/contents/contentBodyUtil';
import type { NamesAttachedReactionsList, NamesAttachedReactionsScore } from '@/lib/voting/namesAttachedReactions';
import type { VotingProps } from '../votingProps';
import { getDocumentHighlights } from '@/lib/voting/reactionDisplayHelpers';
import { SideItemVisibilityContextProvider } from '@/components/dropdowns/posts/SetSideItemVisibility';
import { SideItemsContainer, SideItemsSidebar } from '@/components/contents/SideItems';
import { ContentItemBody } from '@/components/contents/ContentItemBody';
import ContentStyles from '@/components/common/ContentStyles';
import HoveredReactionContextProvider from './HoveredReactionContextProvider';

const styles = defineStyles("ReactIconsPreviewPage", (theme: ThemeType) => ({
  root: {
    display: "flex",
    justifyContent: "center",
    padding: "60px 16px 100px",
  },
  body: {
    maxWidth: 682,
    minWidth: 0,
  },
  title: {
    ...theme.typography.postStyle,
    fontSize: "3rem",
    lineHeight: 1.1,
    margin: "0 0 32px",
  },
  sidebar: {
    position: "relative",
    width: 120,
    marginLeft: 24,
    flexShrink: 0,
    [breakpoints.down('sm')]: {
      width: 48,
      marginLeft: 0,
    },
  },
}));

type PreviewReact = {
  /** Key of the react in `namesAttachedReactions` */
  react: string,
  /** Shown before the text, when a section has several icons (candidates, or a pair of reacts) */
  option?: string,
  before?: string,
  /** The text the inline react is attached to. Must be unique on the page. */
  quote: string,
  after?: string,
};

type PreviewSection = { heading: string, reacts: PreviewReact[] };

type PreviewGroup = { title: string, sections: PreviewSection[] };

const previewGroups: PreviewGroup[] = [
  {
    title: "Most confident",
    sections: [
      {
        heading: "Write a post!",
        reacts: [
          { react: "write-a-post", before: "I only learned last week that ", quote: "the history of the village clock is far stranger than the plaque suggests", after: ". It has stopped four times, and each time someone different claimed the credit." },
        ],
      },
      {
        heading: "Big if true",
        reacts: [
          { react: "big-if-true", quote: "The lake is apparently one metre deeper every morning" },
        ],
      },
      {
        heading: "That was helpful",
        reacts: [
          { react: "helpful", quote: "The form is on the second floor behind the plant" },
        ],
      },
      {
        heading: "Galaxy-brained",
        reacts: [
          { react: "galaxy-brained", quote: "If every seat is a window seat then nobody can complain" },
        ],
      },
      {
        heading: "Failing to parse",
        reacts: [
          { react: "failing-to-parse", quote: "The committee that the report that the board commissioned criticised resigned" },
        ],
      },
    ],
  },
  {
    title: "Worth trying",
    sections: [
      {
        heading: "Yes / No",
        reacts: [
          { react: "yes", option: "Yes", quote: "Should we hold the picnic even if it rains?", after: " We do have two large tents." },
          { react: "no", option: "No", quote: "Would anyone object if I replaced all the chairs with beanbags?", after: " The offer ends on Friday." },
        ],
      },
      {
        heading: "Good paraphrase! / Bad paraphrase",
        reacts: [
          { react: "good-paraphrase", option: "Good paraphrase!", before: "So if I have understood correctly, ", quote: "you are not against the new bridge, you just want the ferry kept until it is finished" },
          { react: "bad-paraphrase", option: "Bad paraphrase", before: "So what you are really saying is that ", quote: "you want to replace the whole orchestra with one very loud drum" },
        ],
      },
      {
        heading: "Strawman / Good steelman!",
        reacts: [
          { react: "strawman-scarecrow", option: "Strawman", quote: "The gardeners would like all flowers to be grey" },
          { react: "steelman", option: "Good steelman!", quote: "I never use the bus lane yet the argument for it is better than mine" },
        ],
      },
      {
        heading: "Not planning to respond, but feel free to bid",
        reacts: [
          { react: "not-responding-open-to-bids", quote: "Please explain your view of every kind of cheese" },
        ],
      },
      {
        heading: "Honorable / Dishonorable",
        reacts: [
          { react: "honorable", option: "Honorable", quote: "She told the judges about the extra point" },
          { react: "dishonorable", option: "Dishonorable", quote: "He blamed the flood on the new apprentice" },
        ],
      },
    ],
  },
  {
    title: "Unsure whether to try these out",
    sections: [
      {
        heading: "Shoggoth",
        reacts: [
          { react: "shoggoth", quote: "It answered politely in a language nobody had taught it" },
        ],
      },
      {
        heading: "What.",
        reacts: [
          { react: "what", before: "We looked into it, and ", quote: "the lost parcel had been delivered to the same address in a different century" },
        ],
      },
    ],
  },
  {
    title: "Work in progress",
    sections: [
      {
        heading: "Bayes point",
        reacts: [
          { react: "bayes-point-curve", option: "Bell curve", quote: "I wrote down the winning score before the match began" },
          { react: "bayes-point-coin", option: "B coin", quote: "My forecast was forty one visitors and we had forty two" },
          { react: "bayes-point-venn", option: "Overlapping circles", quote: "As I guessed it was the left valve and not the right one" },
          { react: "bayes-point-crystal-ball", option: "Crystal ball", quote: "I said in March that the ferry would be cancelled by June" },
          { react: "bayes-point-calibration", option: "Calibration chart", quote: "Of the things I called seventy percent likely about seventy percent happened" },
        ],
      },
      {
        heading: "Forgiven",
        reacts: [
          { react: "forgiven-dove", option: "Dove", quote: "I am sorry that I missed your concert" },
          { react: "forgiven-dove-curve", option: "Dove, single curve", quote: "I was short with you on the phone and you deserved better" },
          { react: "forgiven-olive-branch", option: "Hand with olive branch", quote: "I blamed you for the flood and it was my tap" },
          { react: "forgiven-branch", option: "Olive branch", quote: "I told everyone your surprise and I feel awful" },
        ],
      },
      {
        heading: "Good work!",
        reacts: [
          { react: "good-work-crossed-tools", option: "Crossed tools", quote: "The heating works in every room for the first time" },
          { react: "good-work-toolbox", option: "Toolbox", quote: "I sorted ten years of receipts into a single table" },
        ],
      },
      {
        heading: "This is a misquote",
        reacts: [
          { react: "misquote-solid-strike", option: "Solid strike", quote: "The leaflet says the garden was moved here by barge" },
          { react: "misquote-corner-cross", option: "Corner cross", quote: "The menu says the soup was invented on a dare" },
        ],
      },
      {
        heading: "Respect",
        reacts: [
          { react: "respect", option: "Half face", quote: "I walked back to pay for the pear I had eaten" },
          { react: "respect-full-face", option: "Full face", quote: "I carried the piano back up because she asked" },
          { react: "respect-round-face", option: "Rounder face", quote: "I learned the whole song so that he would not sing alone" },
        ],
      },
      {
        heading: "Positive-sum trade",
        reacts: [
          { react: "positive-sum-trade-hands", option: "Hands", quote: "I fix your fence and you teach my son the cello" },
          { react: "positive-sum-trade-arrows", option: "Arrows", quote: "Swap your spare apples for our spare jars" },
        ],
      },
      {
        heading: "That which can be destroyed by the truth should be",
        reacts: [
          { react: "destroyed-by-truth", option: "Torch and page", quote: "The old record turned out to be a typing error" },
          { react: "destroyed-by-truth-torch", option: "Torch only", quote: "We measured the famous oak and it is a sycamore" },
          { react: "destroyed-by-truth-engulfed", option: "Page in flames", quote: "Our founding legend was written by the gift shop" },
          { react: "destroyed-by-truth-tower", option: "Burning tower", quote: "The secret passage leads to a cupboard" },
          { react: "destroyed-by-truth-crown", option: "Crown in flames", quote: "The royal line turns out to begin with a clerical error" },
        ],
      },
      {
        heading: "Misleading",
        reacts: [
          { react: "misleading-compass", option: "Compass and magnet", quote: "Nine out of ten people we chose agreed with us" },
          { react: "misleading-graph", option: "Graph", quote: "The hotel is minutes from the beach by helicopter" },
        ],
      },
    ],
  },
  {
    title: "The twelve virtues of rationality",
    sections: [
      {
        heading: "Curiosity",
        reacts: [
          { react: "virtue-curiosity-a", option: "Question mark (from the posters)", quote: "I stayed up until three to find out why the well hums" },
          { react: "curiosity", option: "Cluster of question marks", before: "I would love to know ", quote: "who keeps repainting the old postbox every winter" },
          { react: "virtue-curiosity-j", option: "Cat sniffing", quote: "I followed the smell of oranges and found a door behind the shelves" },
          { react: "virtue-curiosity-k", option: "Cat setting out", quote: "I had no reason to walk down that lane except that I never had" },
          { react: "virtue-curiosity-l", option: "Cat, nose to a dot", quote: "There was one odd number in the table and I had to know why" },
          { react: "virtue-curiosity-m", option: "Cat peering down", quote: "I leaned over the wall to see what was making that sound" },
          { react: "virtue-curiosity-c", option: "Cat over a ledge", quote: "I took the radio apart just to see where the voices were" },
          { react: "virtue-curiosity-d", option: "Cat in a box", quote: "Nobody told me what was in the crate so I opened it" },
        ],
      },
      {
        heading: "Relinquishment",
        reacts: [
          { react: "virtue-relinquishment-a", quote: "I burned my old notes once I saw the error on page one" },
        ],
      },
      {
        heading: "Lightness",
        reacts: [
          { react: "virtue-lightness-a", quote: "You showed me one good graph and I changed my mind on the spot" },
        ],
      },
      {
        heading: "Evenness",
        reacts: [
          { react: "virtue-evenness-a", option: "Level line (from the posters)", quote: "I checked the studies I liked just as hard as the ones I hated" },
          { react: "virtue-evenness-b", option: "Scales", quote: "Both sides sent me letters and I read them in random order" },
        ],
      },
      {
        heading: "Argument",
        reacts: [
          { react: "virtue-argument-a", option: "Two circles (from the posters)", quote: "Tell me where I am wrong and please do not be gentle" },
          { react: "virtue-argument-f", option: "Smaller circles, crossing curves", quote: "We have been over this twice and I still want to hear your side" },
          { react: "virtue-argument-d", option: "Smaller circles, bold curves", quote: "You have convinced me on the second point but not the first" },
          { react: "virtue-argument-e", option: "Smaller circles, tapered curves", quote: "I think the opposite and here is the test that would settle it" },
        ],
      },
      {
        heading: "Empiricism",
        reacts: [
          { react: "virtue-empiricism-a", quote: "Rather than guess I went outside and counted the swans" },
        ],
      },
      {
        heading: "Simplicity",
        reacts: [
          { react: "virtue-simplicity-a", quote: "It is all one rule once you remove the exceptions" },
        ],
      },
      {
        heading: "Humility",
        reacts: [
          { react: "virtue-humility-a", quote: "I am probably wrong about this so I left us a way back" },
        ],
      },
      {
        heading: "Perfectionism",
        reacts: [
          { react: "virtue-perfectionism-a", quote: "The answer was nearly right so I started again" },
        ],
      },
      {
        heading: "Precision",
        reacts: [
          { react: "virtue-precision-a", quote: "I expect between forty and forty four visitors on Sunday" },
        ],
      },
      {
        heading: "Scholarship",
        reacts: [
          { react: "virtue-scholarship-a", quote: "I learned some chemistry so that I could follow the pottery" },
        ],
      },
      {
        heading: "The void",
        reacts: [
          { react: "virtue-void-a", option: "Empty frame (from the posters)", quote: "I followed every rule and still got it wrong so the rules must go" },
          { react: "virtue-void-g", option: "Sword, impact", quote: "The method failed so I dropped it and measured the thing directly" },
          { react: "virtue-void-j", option: "Sword, sweeping slash", quote: "Every paragraph that does not move us toward the answer can go" },
          { react: "virtue-void-k", option: "Sword, slash with impact", quote: "We can admire the theory after it has told us where the leak is" },
          { react: "virtue-void-l", option: "Sword, rising slash", quote: "I threw out the framework and kept the prediction" },
          { react: "virtue-void-m", option: "Sword, back slash", quote: "Whatever you call the approach it has to end in the right number" },
          { react: "virtue-void-h", option: "Sword, focus lines", quote: "There is one thing to find out here and the rest is decoration" },
        ],
      },
    ],
  },
];

const introHtml = "<p>New react icons, shown as inline reacts. Hover over an icon in the right-hand margin to see its name and description. Reacts that still have several options are further down, under Work in progress and The twelve virtues of rationality. The text and readers are made up, and voting is disabled on this page.</p>";

function getSectionsHtml(sections: PreviewSection[]): string {
  return sections.map(({heading, reacts}) => {
    const paragraphs = reacts.map(({option, before="", quote, after="."}) =>
      `<p>${option ? `<strong>${option}${option.endsWith("!") ? "" : ":"}</strong> ` : ""}${before}${quote}${after}</p>`
    );
    return `<h2>${heading}</h2>${paragraphs.join("")}`;
  }).join("");
}

function getPreviewHtml(): string {
  return introHtml + previewGroups.map(({title, sections}) =>
    `<h1>${title}</h1>${getSectionsHtml(sections)}`
  ).join("");
}

function getPreviewReactions(): NamesAttachedReactionsList {
  const allReacts = previewGroups.flatMap(group => group.sections).flatMap(section => section.reacts);
  return Object.fromEntries(allReacts.map(({react, quote}, i) => [react, [{
    userId: `previewReader${i+1}`,
    displayName: `Example Reader ${i+1}`,
    karma: 1000,
    reactType: "created" as const,
    quotes: [quote],
  }]]));
}

function getPreviewVoteProps(): VotingProps<VoteableTypeClient> {
  const extendedScore: NamesAttachedReactionsScore = {
    approvalVoteCount: 0,
    agreement: 0,
    agreementVoteCount: 0,
    reacts: getPreviewReactions(),
  };
  return {
    // Voting is a no-op, because the document on this page isn't in the database.
    vote: async () => {},
    collectionName: "Posts",
    document: {
      _id: "reactIconsPreview",
      score: 0,
      baseScore: 0,
      voteCount: 0,
      extendedScore,
      currentUserVote: null,
      currentUserExtendedVote: null,
    },
    baseScore: 0,
    voteCount: 0,
  };
}

/**
 * Shows candidate react icons as inline reacts on made-up text, using the same
 * components as a real post page.
 *
 * TODO: This page is for choosing icons. Delete it (and its route) before
 * merging this branch.
 */
const ReactIconsPreviewPage = () => {
  const classes = useStyles(styles);
  const contentRef = useRef<ContentItemBodyImperative|null>(null);
  const html = useMemo(() => getPreviewHtml(), []);
  const voteProps = useMemo(() => getPreviewVoteProps(), []);
  const highlights = useMemo(() => getDocumentHighlights(voteProps), [voteProps]);

  return <SideItemsContainer>
    <SideItemVisibilityContextProvider post={undefined}>
      <div className={classes.root}>
        <div className={classes.body}>
          <h1 className={classes.title}>New react icons</h1>
          <ContentStyles contentType="post">
            <HoveredReactionContextProvider voteProps={voteProps}>
              <ContentItemBody
                dangerouslySetInnerHTML={{__html: html}}
                ref={contentRef}
                description="react icons preview"
                replacedSubstrings={highlights}
              />
            </HoveredReactionContextProvider>
          </ContentStyles>
        </div>
        <div className={classes.sidebar}>
          <SideItemsSidebar/>
        </div>
      </div>
    </SideItemVisibilityContextProvider>
  </SideItemsContainer>
}

export default ReactIconsPreviewPage;
