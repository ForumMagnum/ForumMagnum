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

const previewSections: Array<{ heading: string, reacts: PreviewReact[] }> = [
  {
    heading: "Write a post!",
    reacts: [
      { react: "write-a-post", before: "I only learned last week that ", quote: "the history of the village clock is far stranger than the plaque suggests", after: ". It has stopped four times, and each time someone different claimed the credit." },
    ],
  },
  {
    heading: "What",
    reacts: [
      { react: "what", before: "We looked into it, and ", quote: "the lost parcel had been delivered to the same address in a different century" },
    ],
  },
  {
    heading: "Curiosity",
    reacts: [
      { react: "curiosity", before: "I would love to know ", quote: "who keeps repainting the old postbox every winter" },
    ],
  },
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
    heading: "Failing to parse",
    reacts: [
      { react: "failing-to-parse", quote: "The committee that the report that the board commissioned criticised resigned" },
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
      { react: "steelman-arms-out", option: "Arms out", quote: "I disagree with the ban but its supporters are right about the noise" },
      { react: "steelman-flexing", option: "Flexing", quote: "The best argument for closing the bridge is that it saves the ferry" },
    ],
  },
  {
    heading: "This is a misquote",
    reacts: [
      { react: "misquote-a", option: "Original", quote: "The mayor said that rain is optional" },
      { react: "misquote-no-entry", option: "No entry", quote: "The sign says swimming is compulsory after dark" },
      { react: "misquote-slash", option: "Slash", quote: "The letter says the tower is owed an apology" },
      { react: "misquote-strike", option: "Strike", quote: "The guide says that all the owls are employees" },
      { react: "misquote-solid-strike", option: "Solid strike", quote: "The leaflet says the museum is mostly corridor" },
      { react: "misquote-outline-strike", option: "Outlined strike", quote: "The brochure says the hill is taller on weekends" },
      { react: "misquote-cross", option: "Cross", quote: "The poster says the lighthouse is only decorative" },
      { react: "misquote-corner-cross", option: "Corner cross", quote: "The menu says the soup was invented on a dare" },
    ],
  },
  {
    heading: "Respect",
    reacts: [
      { react: "respect", option: "Half face", quote: "I walked back to pay for the pear I had eaten" },
      { react: "respect-full-face", option: "Full face", quote: "I carried the piano back up because she asked" },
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
    heading: "Shoggoth",
    reacts: [
      { react: "shoggoth", option: "Smiley face", quote: "It answered politely in a language nobody had taught it" },
      { react: "shoggoth-one-eye", option: "One eye", quote: "It finished my sentence before I had thought of it" },
      { react: "shoggoth-two-eyes", option: "Two eyes", quote: "It said good morning to someone standing behind me" },
      { react: "shoggoth-eldritch-eye", option: "Eldritch eye", quote: "It drew a map of the building including the rooms we have not built" },
    ],
  },
  {
    heading: "That which can be destroyed by the truth should be",
    reacts: [
      { react: "destroyed-by-truth", option: "Torch and page", quote: "The old record turned out to be a typing error" },
      { react: "destroyed-by-truth-torch", option: "Torch only", quote: "We measured the famous oak and it is a sycamore" },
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
  {
    heading: "Not planning to respond, but feel free to bid",
    reacts: [
      { react: "not-responding-open-to-bids", quote: "Please explain your view of every kind of cheese" },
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
      { react: "galaxy-brained-a", option: "Spiral brain", quote: "If we never open the shop then it can never close" },
      { react: "galaxy-brained-b", option: "Galaxy in a head", quote: "The best way to win at chess is to own the board" },
      { react: "galaxy-brained-bold", option: "Galaxy in a head, bold", quote: "The ship cannot sink if we agree to call it a submarine" },
      { react: "galaxy-brained-c", option: "Brain with a ring", quote: "We can save time by abolishing Thursdays" },
    ],
  },
  {
    heading: "Misleading",
    reacts: [
      { react: "misleading-compass", option: "Compass and magnet", quote: "Nine out of ten people we chose agreed with us" },
      { react: "misleading-graph", option: "Graph", quote: "The hotel is minutes from the beach by helicopter" },
    ],
  },
];

const introHtml = "<p>New react icons, shown as inline reacts. Hover over an icon in the right-hand margin to see its name and description. Where a react has several options, we haven't picked one yet. The text and readers are made up, and voting is disabled on this page.</p>";

function getPreviewHtml(): string {
  return introHtml + previewSections.map(({heading, reacts}) => {
    const paragraphs = reacts.map(({option, before="", quote, after="."}) =>
      `<p>${option ? `<strong>${option}:</strong> ` : ""}${before}${quote}${after}</p>`
    );
    return `<h2>${heading}</h2>${paragraphs.join("")}`;
  }).join("");
}

function getPreviewReactions(): NamesAttachedReactionsList {
  const allReacts = previewSections.flatMap(section => section.reacts);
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
