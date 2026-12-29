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
  /** Shown before the text, when a section has several candidate icons */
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
    ],
  },
  {
    title: "Probably good ideas",
    sections: [
      {
        heading: "Curiosity",
        reacts: [
          { react: "curiosity", before: "I would love to know ", quote: "who keeps repainting the old postbox every winter" },
        ],
      },
      {
        heading: "Failing to parse",
        reacts: [
          { react: "failing-to-parse", quote: "The committee that the report that the board commissioned criticised resigned" },
        ],
      },
      {
        heading: "Honorable",
        reacts: [
          { react: "honorable", quote: "She told the judges about the extra point" },
        ],
      },
      {
        heading: "Dishonorable",
        reacts: [
          { react: "dishonorable", quote: "He blamed the flood on the new apprentice" },
        ],
      },
    ],
  },
  {
    title: "Boring but probably useful",
    sections: [
      {
        heading: "Yes",
        reacts: [
          { react: "yes", quote: "Should we hold the picnic even if it rains?", after: " We do have two large tents." },
        ],
      },
      {
        heading: "No",
        reacts: [
          { react: "no", quote: "Would anyone object if I replaced all the chairs with beanbags?", after: " The offer ends on Friday." },
        ],
      },
      {
        heading: "Good paraphrase!",
        reacts: [
          { react: "good-paraphrase", before: "So if I have understood correctly, ", quote: "you are not against the new bridge, you just want the ferry kept until it is finished" },
        ],
      },
      {
        heading: "Bad paraphrase",
        reacts: [
          { react: "bad-paraphrase", before: "So what you are really saying is that ", quote: "you want to replace the whole orchestra with one very loud drum" },
        ],
      },
      {
        heading: "Strawman",
        reacts: [
          { react: "strawman-scarecrow", quote: "The gardeners would like all flowers to be grey" },
        ],
      },
      {
        heading: "Good steelman!",
        reacts: [
          { react: "steelman", quote: "I never use the bus lane yet the argument for it is better than mine" },
        ],
      },
      {
        heading: "Not planning to respond, but feel free to bid",
        reacts: [
          { react: "not-responding-open-to-bids", quote: "Please explain your view of every kind of cheese" },
        ],
      },
    ],
  },
  {
    title: "Not sold on these",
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
          { react: "virtue-curiosity-c", option: "Cat over a ledge", quote: "I took the radio apart just to see where the voices were" },
          { react: "virtue-curiosity-d", option: "Cat in a box", quote: "Nobody told me what was in the crate so I opened it" },
          { react: "virtue-curiosity-e", option: "Cat with a question-mark tail", quote: "I followed the odd noise all the way to the boiler room" },
        ],
      },
      {
        heading: "Relinquishment",
        reacts: [
          { react: "virtue-relinquishment-a", option: "Flame (from the posters)", quote: "I burned my old notes once I saw the error on page one" },
          { react: "virtue-relinquishment-b", option: "Releasing a bird", quote: "I loved that theory and today I let it go" },
          { react: "virtue-relinquishment-c", option: "Letting go of a balloon", quote: "We held on to the old map for years and it was never right" },
        ],
      },
      {
        heading: "Lightness",
        reacts: [
          { react: "virtue-lightness-a", option: "Feather (from the posters)", quote: "You showed me one good graph and I changed my mind on the spot" },
          { react: "virtue-lightness-b", option: "Leaf on the wind", quote: "The survey came back the other way so now I think the other thing" },
          { react: "virtue-lightness-c", option: "Dandelion seed", quote: "I have no stake in this and will go wherever the numbers go" },
        ],
      },
      {
        heading: "Evenness",
        reacts: [
          { react: "virtue-evenness-a", option: "Level line (from the posters)", quote: "I checked the studies I liked just as hard as the ones I hated" },
          { react: "virtue-evenness-b", option: "Scales", quote: "Both sides sent me letters and I read them in random order" },
          { react: "virtue-evenness-c", option: "Spirit level", quote: "I wrote down what would change my mind before I looked" },
        ],
      },
      {
        heading: "Argument",
        reacts: [
          { react: "virtue-argument-a", option: "Two circles (from the posters)", quote: "Tell me where I am wrong and please do not be gentle" },
          { react: "virtue-argument-b", option: "Speech bubbles", quote: "We disagreed for an hour and both left knowing more" },
          { react: "virtue-argument-c", option: "Face to face", quote: "Let us find a test that would settle this between us" },
        ],
      },
      {
        heading: "Empiricism",
        reacts: [
          { react: "virtue-empiricism-a", option: "Eye (from the posters)", quote: "Rather than guess I went outside and counted the swans" },
          { react: "virtue-empiricism-b", option: "Flask", quote: "I baked it twice with yeast and twice without" },
          { react: "virtue-empiricism-c", option: "Tree with roots and fruit", quote: "If I am right then the pond should freeze by Thursday" },
        ],
      },
      {
        heading: "Simplicity",
        reacts: [
          { react: "virtue-simplicity-a", option: "Solid circle (from the posters)", quote: "It is all one rule once you remove the exceptions" },
          { react: "virtue-simplicity-b", option: "Razor", quote: "The ghost needs six assumptions and the draught needs one" },
          { react: "virtue-simplicity-c", option: "Paper plane", quote: "I cut the plan to a single page and nothing was lost" },
        ],
      },
      {
        heading: "Humility",
        reacts: [
          { react: "virtue-humility-a", option: "Small figure (from the posters)", quote: "I am probably wrong about this so I left us a way back" },
          { react: "virtue-humility-b", option: "Foot of a mountain", quote: "The more I read about glaciers the smaller my opinion gets" },
          { react: "virtue-humility-c", option: "Parachute", quote: "I packed for the forecast and also for the forecast being wrong" },
        ],
      },
      {
        heading: "Perfectionism",
        reacts: [
          { react: "virtue-perfectionism-a", option: "Ring (from the posters)", quote: "The answer was nearly right so I started again" },
          { react: "virtue-perfectionism-b", option: "Diamond", quote: "This is my ninth draft and I can finally see what was wrong with the eighth" },
          { react: "virtue-perfectionism-c", option: "Ladder to a star", quote: "I fixed one bad habit and it showed me three others" },
        ],
      },
      {
        heading: "Precision",
        reacts: [
          { react: "virtue-precision-a", option: "Triangles (from the posters)", quote: "I expect between forty and forty four visitors on Sunday" },
          { react: "virtue-precision-b", option: "Calipers", quote: "The crack has grown by two millimetres since March" },
          { react: "virtue-precision-c", option: "Threaded needle", quote: "I do not mean most birds and I do mean this wren" },
        ],
      },
      {
        heading: "Scholarship",
        reacts: [
          { react: "virtue-scholarship-a", option: "Aleph (from the posters)", quote: "I learned some chemistry so that I could follow the pottery" },
          { react: "virtue-scholarship-b", option: "Stack of books", quote: "There is a whole field on this and it is older than the railway" },
          { react: "virtue-scholarship-c", option: "Owl on a book", quote: "I read the textbook first and then I read the critics" },
        ],
      },
      {
        heading: "The void",
        reacts: [
          { react: "virtue-void-a", option: "Empty frame (from the posters)", quote: "I followed every rule and still got it wrong so the rules must go" },
          { react: "virtue-void-b", option: "Open doorway", quote: "Never mind what the method says and look at the sky" },
          { react: "virtue-void-c", option: "Sword cut", quote: "All I want from this proof is the right answer" },
        ],
      },
    ],
  },
];

const introHtml = "<p>New react icons, shown as inline reacts. Hover over an icon in the right-hand margin to see its name and description. Reacts that still have several options are further down, under Work in progress and The twelve virtues of rationality. The text and readers are made up, and voting is disabled on this page.</p>";

function getSectionsHtml(sections: PreviewSection[]): string {
  return sections.map(({heading, reacts}) => {
    const paragraphs = reacts.map(({option, before="", quote, after="."}) =>
      `<p>${option ? `<strong>${option}:</strong> ` : ""}${before}${quote}${after}</p>`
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
