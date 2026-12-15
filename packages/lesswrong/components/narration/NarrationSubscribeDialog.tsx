"use client";
import React, { useState } from "react";
import bowser from "bowser";
import classNames from "classnames";
import { defineStyles, useStyles } from "@/components/hooks/useStyles";
import ForumIcon from "@/components/common/ForumIcon";
import LWDialog from "@/components/common/LWDialog";
import { getPodcastFeedUrl, podcastFeeds } from "@/lib/narration/podcastFeeds";

/** The feed that's chosen when the dialog opens: the one that the podcast directories list */
const DEFAULT_FEED_SLUG = "curated-and-popular";

const styles = defineStyles("NarrationSubscribeDialog", (theme: ThemeType) => ({
  paper: {
    width: 460,
    maxWidth: "calc(100% - 32px)",
    padding: "16px 20px 20px",
    fontFamily: theme.palette.fonts.sansSerifStack,
    fontSize: 14,
    lineHeight: "20px",
    color: theme.palette.text.normal,
    // In dark mode, this is what shows where the dialog ends
    border: theme.palette.greyBorder("1px", 0.09),
    borderRadius: 14,
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginRight: -6,
  },
  title: {
    margin: 0,
    fontSize: 17,
    fontWeight: 600,
  },
  closeButton: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: 32,
    height: 32,
    padding: 0,
    color: theme.palette.icon.dim,
    background: "transparent",
    border: "none",
    borderRadius: "50%",
    cursor: "pointer",
    "&:hover": {
      color: theme.palette.text.normal,
      background: theme.palette.greyAlpha(0.07),
    },
    "& svg": {
      width: 20,
      height: 20,
    },
  },
  intro: {
    margin: "2px 0 12px",
    color: theme.palette.text.dim,
  },
  feeds: {
    display: "flex",
    flexDirection: "column",
    gap: 6,
    margin: 0,
    padding: 0,
    border: "none",
  },
  feed: {
    display: "flex",
    alignItems: "flex-start",
    gap: 10,
    padding: "10px 12px",
    border: theme.palette.greyBorder("1px", 0.12),
    borderRadius: 10,
    cursor: "pointer",
    transition: "background 120ms ease-out, border-color 120ms ease-out",
    "&:hover": {
      background: theme.palette.greyAlpha(0.04),
    },
    "& input": {
      flexShrink: 0,
      margin: "3px 0 0",
      accentColor: theme.palette.primary.main,
      cursor: "pointer",
    },
  },
  feedChosen: {
    borderColor: theme.palette.primary.main,
    background: theme.palette.greyAlpha(0.04),
  },
  feedTitle: {
    display: "block",
    fontWeight: 600,
  },
  feedDescription: {
    display: "block",
    fontSize: 13,
    lineHeight: "18px",
    color: theme.palette.text.dim,
  },
  sectionLabel: {
    display: "block",
    margin: "16px 0 6px",
    fontSize: 13,
    color: theme.palette.text.dim,
  },
  appLinks: {
    display: "flex",
    flexWrap: "wrap",
    gap: 6,
  },
  appLink: {
    padding: "8px 12px",
    fontSize: 13,
    fontWeight: 600,
    color: theme.palette.text.alwaysWhite,
    background: theme.palette.primary.main,
    borderRadius: 999,
    transition: "background 120ms ease-out",
    "&:hover": {
      color: theme.palette.text.alwaysWhite,
      background: theme.palette.primary.dark,
      opacity: 1,
    },
  },
  address: {
    display: "flex",
    alignItems: "center",
    gap: 8,
  },
  addressInput: {
    flexGrow: 1,
    minWidth: 0,
    padding: "8px 10px",
    fontFamily: "inherit",
    fontSize: 13,
    color: theme.palette.text.normal,
    background: theme.palette.greyAlpha(0.06),
    border: "none",
    borderRadius: 8,
    textOverflow: "ellipsis",
  },
  copyButton: {
    flexShrink: 0,
    // As wide as the wider of its two labels, so that it doesn't change size when it's pressed
    minWidth: 72,
    padding: "8px 14px",
    fontFamily: "inherit",
    fontSize: 13,
    fontWeight: 600,
    color: theme.palette.text.normal,
    background: theme.palette.greyAlpha(0.06),
    border: "none",
    borderRadius: 999,
    cursor: "pointer",
    transition: "background 120ms ease-out",
    "&:hover": {
      background: theme.palette.greyAlpha(0.11),
    },
  },
}));

interface PodcastAppLink {
  /** The app that the link opens, or what to call it if that's whichever app the device has */
  label: string
  url: string
}

/**
 * Links that hand a feed to a podcast app, for the apps that this kind of
 * device is likely to have. A link to an app that isn't there does nothing,
 * or shows an error, so a device that isn't known to have any gets none.
 *
 * Android has no podcast app of its own. Its podcast apps open pcast: links,
 * and Android asks which of them to use if there are several.
 *
 * Most of these give the feed's address without its scheme, which the app
 * takes to be http. That gets to the feed by the site's redirect to https.
 */
function getPodcastAppLinks(feedUrl: string): PodcastAppLink[] {
  const addressWithoutScheme = feedUrl.replace(/^https?:\/\//, "");
  const applePodcasts = { label: "Apple Podcasts", url: `podcast://${addressWithoutScheme}` };
  if (bowser.ios) {
    return [
      applePodcasts,
      { label: "Overcast", url: `overcast://x-callback-url/add?url=${encodeURIComponent(feedUrl)}` },
      { label: "Pocket Casts", url: `pktc://subscribe/${addressWithoutScheme}` },
    ];
  }
  if (bowser.mac) {
    return [applePodcasts];
  }
  if (bowser.android) {
    return [{ label: "Your podcast app", url: `pcast://${addressWithoutScheme}` }];
  }
  return [];
}

/**
 * Offers the podcast feeds of narrated posts: a choice of feed, and for the
 * chosen one, links that open it in a podcast app, and its address to copy
 * into any other.
 */
const NarrationSubscribeDialog = ({ onClose }: {
  onClose: () => void
}) => {
  const classes = useStyles(styles);
  const [chosenFeedSlug, setChosenFeedSlug] = useState(DEFAULT_FEED_SLUG);
  const [copiedFeedSlug, setCopiedFeedSlug] = useState<string|null>(null);

  const chosenFeed = podcastFeeds.find(feed => feed.slug === chosenFeedSlug);
  if (!chosenFeed) {
    throw new Error(`No podcast feed found with: slug=${chosenFeedSlug}`);
  }
  const feedUrl = getPodcastFeedUrl(chosenFeed);
  const appLinks = getPodcastAppLinks(feedUrl);

  const copyFeedUrl = () => {
    void navigator.clipboard.writeText(feedUrl);
    setCopiedFeedSlug(chosenFeed.slug);
  };

  return <LWDialog open onClose={onClose} maxWidth={false} paperClassName={classes.paper}>
    <div className={classes.header}>
      <h2 className={classes.title}>Subscribe to the podcast</h2>
      <button type="button" className={classes.closeButton} onClick={onClose} aria-label="Close" title="Close">
        <ForumIcon icon="Close" />
      </button>
    </div>
    <p className={classes.intro}>Narrations of LessWrong posts, in your podcast app.</p>

    <fieldset className={classes.feeds} aria-label="Podcast feed">
      {podcastFeeds.map(feed => <label
        key={feed.slug}
        className={classNames(classes.feed, { [classes.feedChosen]: feed.slug === chosenFeed.slug })}
      >
        <input
          type="radio"
          name="narration-podcast-feed"
          checked={feed.slug === chosenFeed.slug}
          onChange={() => setChosenFeedSlug(feed.slug)}
        />
        <span>
          <span className={classes.feedTitle}>{feed.title}</span>
          <span className={classes.feedDescription}>{feed.description}</span>
        </span>
      </label>)}
    </fieldset>

    {appLinks.length > 0 && <>
      <div className={classes.sectionLabel}>Subscribe in</div>
      <div className={classes.appLinks}>
        {appLinks.map(({ label, url }) => <a key={label} href={url} className={classes.appLink}>{label}</a>)}
      </div>
    </>}

    <label className={classes.sectionLabel} htmlFor="narration-podcast-feed-address">
      {appLinks.length > 0 ? "Or copy the feed’s address into a podcast app" : "Copy the feed’s address into your podcast app"}
    </label>
    <div className={classes.address}>
      <input
        id="narration-podcast-feed-address"
        className={classes.addressInput}
        type="text"
        readOnly
        value={feedUrl}
        onFocus={event => event.target.select()}
      />
      <button type="button" className={classes.copyButton} onClick={copyFeedUrl}>
        {copiedFeedSlug === chosenFeed.slug ? "Copied" : "Copy"}
      </button>
    </div>
  </LWDialog>;
};

export default NarrationSubscribeDialog;
