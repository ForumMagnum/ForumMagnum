import { createHash } from "crypto";
import { createAnonymousContext } from "./vulcan-lib/createContexts";
import { getForumTypeForRequest } from "./utils/requestUtil";
import { replaceMathWithImages } from "./utils/mathImages";
import RSS from 'rss';
import { Comments } from '../server/collections/comments/collection';
import { commentGetAbsolutePageUrlFromDB } from '../lib/collections/comments/helpers';
import { getPodcastEpisodeImage, postGetAbsolutePageUrl } from '../lib/collections/posts/helpers';
import { forumTitleSetting, siteUrlSetting, taglineSetting } from '../lib/instanceSettings';
import { rssTermsToUrl, RSSTerms } from '../lib/rss_urls';
import { accessFilterMultiple, accessFilterSingle } from '../lib/utils/schemaUtils';
import { getCommentParentTitle } from '@/lib/notificationDataHelpers';
import { asyncFilter, asyncMapSequential } from '../lib/utils/asyncUtils';
import { viewTermsToQuery } from '../lib/utils/viewUtils';
import { getCollectionAccessFilter } from './permissions/accessFilters';
import { getPostContents } from './posts/utils';
import { performQueryFromViewParameters } from './resolvers/defaultResolvers';
import { PostsViews } from '@/lib/collections/posts/views';
import { CommentsViews } from '@/lib/collections/comments/views';
import { camelCaseify, combineUrls } from '@/lib/vulcan-lib/utils';
import { userGetDisplayName } from '@/lib/collections/users/helpers';
import { escapeHtml } from '@/lib/utils/sanitize';
import { NARRATION_AUDIO_CONTENT_TYPE } from './narration/elevenLabs';
import { getPodcastFeedEpisodes, getPodcastFeedPath, type PodcastFeed, type PodcastFeedEpisode } from './narration/narrationEpisodes';
import { ANONYMOUS_AUTHOR_NAME, getPublicByline } from './narration/narrationGeneration';
import type { NextRequest } from 'next/server';

const ITUNES_NAMESPACE = "http://www.itunes.com/dtds/podcast-1.0.dtd";
const PODCAST_NAMESPACE = "https://podcastindex.org/namespace/1.0";
const PODCAST_AUTHOR = "LessWrong";
/** Podcast directories write to this address to check that whoever claims one of our shows owns it */
const PODCAST_OWNER_EMAIL = "team@lesswrong.com";
/** An episode's title names all of its post's authors if there are no more than this. If there are more, it names one fewer, and says how many others there are. */
const PODCAST_TITLE_MAX_AUTHORS = 4;
/** How many of a feed's latest episodes the page that a browser is shown lists */
const PODCAST_PAGE_EPISODES = 30;

const bylineFormat = new Intl.ListFormat("en", { style: "long", type: "conjunction" });
const longDateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

/** The control characters that XML 1.0 has no way to contain, escaped or not */
// eslint-disable-next-line no-control-regex
const xmlInvalidCharacterPattern = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g;

/**
 * The rss package puts titles and post text into a feed as they are, and some
 * posts have characters in them that XML can't contain (a vertical tab pasted
 * in from a document, say). A parser that keeps to the standard rejects the
 * whole feed for one of those, so they're taken out of what's served.
 */
function removeXmlInvalidCharacters(xml: string): string {
  return xml.replace(xmlInvalidCharacterPattern, "");
}

type RssFeed = InstanceType<typeof RSS>;
type RssItem = Parameters<RssFeed["item"]>[0];

function renderRssXml(feed: RssFeed, items: RssItem[]): string {
  let newestDate: Date | undefined;
  for (const item of items) {
    feed.item(item);
    const date = new Date(item.date);
    if (!newestDate || date > newestDate) {
      newestDate = date;
    }
  }

  // The rss package uses the render time, which would change the ETag on every rebuild.
  const lastBuildDate = newestDate ? `<lastBuildDate>${newestDate.toUTCString()}</lastBuildDate>` : "";
  return removeXmlInvalidCharacters(feed.xml()).replace(/<lastBuildDate>[^<]*<\/lastBuildDate>/, lastBuildDate);
}

// Vercel handles If-None-Match and 304s. Give it the full response to cache
// and a weak ETag because it can compress the XML before sending it.
export function createRssResponse(xml: string, additionalHeaders?: Record<string, string>): Response {
  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Vercel-CDN-Cache-Control": "max-age=600",
      "ETag": `W/"${createHash("sha1").update(xml).digest("base64url")}"`,
      ...additionalHeaders,
    },
  });
}

export const getMeta = (url: string, context: ResolverContext) => {
  const siteUrl = siteUrlSetting.get(context);

  return {
    title: forumTitleSetting.get(context),
    description: taglineSetting.get(context),
    feed_url: url,
    site_url: siteUrl,
    image_url: "https://res.cloudinary.com/lesswrong-2-0/image/upload/v1497915096/favicon_lncumn.ico"
  };
};

type KarmaThreshold = 2 | 30 | 45 | 75 | 125 | 200;

// LESSWRONG - this was added to handle karmaThresholds
const roundKarmaThreshold = (threshold: number): KarmaThreshold =>
    (threshold < 16 || !threshold) ? 2
  : (threshold < 37) ? 30
  : (threshold < 60) ? 45
  : (threshold < 100) ? 75
  : (threshold < 162) ? 125
  : 200;

function getRssDescription(html: string | null | undefined, discussionUrl: string, context: ResolverContext): string {
  const body = replaceMathWithImages(html ?? "", siteUrlSetting.get(context));
  return `${body}<br/><br/><a href="${escapeHtml(discussionUrl)}">Discuss</a>`;
}

async function getPostAuthorForRSS(post: DbPost, context: ResolverContext) {
  if (!post.userId) return null;
  return await accessFilterSingle(null, "Users", await context.loaders.Users.load(post.userId), context);
}

export const servePostRSS = async (terms: RSSTerms, req: NextRequest) => {
  // LESSWRONG - this was added to handle karmaThresholds
  let karmaThreshold = terms.karmaThreshold = roundKarmaThreshold(parseInt(terms.karmaThreshold, 10));
  const context = createAnonymousContext({forumType: getForumTypeForRequest(req)});
  const url = rssTermsToUrl(terms, context.forumType);
  const feed = new RSS(getMeta(url, context));

  // We renamed the rss views to no longer have dashes in them
  if (terms.view?.includes('-')) {
    terms.view = camelCaseify(terms.view);
  }

  const parameters = await viewTermsToQuery(PostsViews, terms, undefined, context);
  delete parameters['options']['sort']['sticky'];

  parameters.options.limit = 10;

  const posts = await performQueryFromViewParameters(context.Posts, {view: terms.view}, parameters);
  const checkPostAccess = getCollectionAccessFilter("Posts");
  const visiblePosts = await asyncFilter(posts, post => checkPostAccess(null, post, context));

  const items = await Promise.all(visiblePosts.map(async (post) => {
    const [contents, author] = await Promise.all([
      getPostContents(post, {}, context),
      getPostAuthorForRSS(post, context),
    ]);

    // LESSWRONG - this was added to handle karmaThresholds
    let thresholdDate = (karmaThreshold === 2)  ? post.scoreExceeded2Date
                      : (karmaThreshold === 30) ? post.scoreExceeded30Date
                      : (karmaThreshold === 45) ? post.scoreExceeded45Date
                      : (karmaThreshold === 75) ? post.scoreExceeded75Date
                      : (karmaThreshold === 125) ? post.scoreExceeded125Date
                      : (karmaThreshold === 200) ? post.scoreExceeded200Date
                      : null;
    thresholdDate = thresholdDate || post.postedAt;
    let viewDate = (terms.view === "frontpageRss") ? post.frontpageDate
                 : (terms.view === "curatedRss")   ? post.curatedDate
                 : (terms.view === "metaRss")      ? post.metaDate
                 : null;
    viewDate = viewDate || post.postedAt;

    const date = (viewDate > thresholdDate) ? viewDate : thresholdDate;

    const url = postGetAbsolutePageUrl(post, context.forumType);
    return {
      title: post.title,
      description: getRssDescription(contents?.html, `${url}#comments`, context),
      author: author?.displayName ?? "[anonymous]",
      date,
      guid: post._id,
      url,
    };
  }));

  return renderRssXml(feed, items);
};

export const serveCommentRSS = async (terms: RSSTerms, req: NextRequest) => {
  const context = createAnonymousContext({forumType: getForumTypeForRequest(req)});
  const url = rssTermsToUrl(terms, context.forumType);
  const feed = new RSS(getMeta(url, context));

  const parameters = await viewTermsToQuery(CommentsViews, terms, undefined, context);
  parameters.options.limit = 50;
  const comments = await performQueryFromViewParameters(Comments, {view: terms.view}, parameters);
  const restrictedComments = await accessFilterMultiple(null, 'Comments', comments, context) as DbComment[];

  const items = await asyncMapSequential(restrictedComments, async (comment) => {
    const url = await commentGetAbsolutePageUrlFromDB(comment, context);
    const parentTitle = await getCommentParentTitle(comment, context);
    return {
      title: 'Comment on ' + parentTitle,
      description: getRssDescription(comment.contents?.html, url, context),
      author: comment.author ?? undefined,
      date: comment.postedAt,
      url,
      guid: comment._id,
    };
  });

  return renderRssXml(feed, items);
};

/** The authors that an episode's title names: all of them, or if there are many, the first few and how many others there are */
function getTitleByline(authorNames: string[]): string {
  if (authorNames.length <= PODCAST_TITLE_MAX_AUTHORS) {
    return bylineFormat.format(authorNames);
  }
  const namedAuthors = authorNames.slice(0, PODCAST_TITLE_MAX_AUTHORS - 1);
  return bylineFormat.format([...namedAuthors, `${authorNames.length - namedAuthors.length} others`]);
}

function padToTwoDigits(value: number): string {
  return String(value).padStart(2, "0");
}

/** How far into an episode something is, in the form that podcast apps recognise in show notes and make into a link to that moment */
function formatEpisodeTimestamp(positionMs: number): string {
  const totalSeconds = Math.floor(positionMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutesAndSeconds = `${padToTwoDigits(Math.floor((totalSeconds % 3600) / 60))}:${padToTwoDigits(totalSeconds % 60)}`;
  return hours > 0 ? `${hours}:${minutesAndSeconds}` : minutesAndSeconds;
}

/**
 * What a podcast app shows about an episode: where the post links to, if
 * it's a linkpost; the start of the post; when each of its sections begins
 * in the episode; when it was posted (the episode's own date is when the post
 * joined the feed, which can be weeks later), with a link to it; and that
 * it's read by an AI.
 */
function getEpisodeShowNotes({ post, episode, chapters }: PodcastFeedEpisode, postUrl: string): string {
  const linkpostUrl = post.url && escapeHtml(post.url);
  const excerptParagraphs = episode.excerpt ? episode.excerpt.split("\n\n") : [];
  const outlineLines = chapters.map(({ startMs, title }) => `(${formatEpisodeTimestamp(startMs)}) ${escapeHtml(title)}`);
  return [
    ...(linkpostUrl ? [`<p>This is a linkpost for <a href="${linkpostUrl}">${linkpostUrl}</a></p>`] : []),
    ...excerptParagraphs.map(paragraph => `<p>${escapeHtml(paragraph).replace(/\n/g, "<br/>")}</p>`),
    ...(outlineLines.length > 0 ? [`<p>Outline:<br/>${outlineLines.join("<br/>")}</p>`] : []),
    `<p>First published on ${longDateFormat.format(post.postedAt)}. <a href="${postUrl}">Read this post on LessWrong</a>.</p>`,
    "<p>This is an AI narration.</p>",
  ].join("");
}

interface PodcastFeedItem {
  title: string
  showNotes: string
  /** All of the post's authors */
  authorNames: string
  postUrl: string
  feedEpisode: PodcastFeedEpisode
}

async function getPodcastFeedItem(feedEpisode: PodcastFeedEpisode, context: ResolverContext): Promise<PodcastFeedItem> {
  const { post } = feedEpisode;
  const byline = await getPublicByline(post, context);
  const authorNames = byline.map(author => userGetDisplayName(author, context.forumType) || ANONYMOUS_AUTHOR_NAME);
  const postUrl = postGetAbsolutePageUrl(post, context.forumType);
  return {
    title: `“${post.title.trim()}” by ${getTitleByline(authorNames)}`,
    showNotes: getEpisodeShowNotes(feedEpisode, postUrl),
    authorNames: bylineFormat.format(authorNames),
    postUrl,
    feedEpisode,
  };
}

/** The element that gives an episode an image of its own. An episode whose post has none is shown with the feed's cover art. */
function getEpisodeImageElements(post: DbPost) {
  const imageUrl = getPodcastEpisodeImage(post);
  return imageUrl ? [{ "itunes:image": { _attr: { href: imageUrl } } }] : [];
}

interface PodcastFeedContents {
  feedUrl: string
  coverArtUrl: string
  siteUrl: string
  /** The feed's latest episodes, newest first */
  items: PodcastFeedItem[]
}

/** A feed's addresses and its latest episodes: at most `maxEpisodes` of them, if that isn't null */
async function getPodcastFeedContents(podcastFeed: PodcastFeed, maxEpisodes: number|null): Promise<PodcastFeedContents> {
  const context = createAnonymousContext({ forumType: "LessWrong" });
  const siteUrl = siteUrlSetting.get(context);
  const episodes = await getPodcastFeedEpisodes(podcastFeed, maxEpisodes, context);
  return {
    feedUrl: combineUrls(siteUrl, getPodcastFeedPath(podcastFeed)),
    coverArtUrl: combineUrls(siteUrl, podcastFeed.coverArtPath),
    siteUrl,
    items: await Promise.all(episodes.map(episode => getPodcastFeedItem(episode, context))),
  };
}

/**
 * A podcast feed of narrated posts. Both sites serve the same feeds, which
 * are LessWrong's.
 *
 * A podcast app that was subscribed to the feed that this one takes the
 * place of gets here by a redirect from that feed's address. The
 * itunes:new-feed-url element is what tells Apple Podcasts to keep the
 * address it was sent on to, and the show's podcast:guid and its episodes'
 * IDs are the ones that the old feed gave, so that apps take it for the same
 * show with the same episodes.
 */
export const servePodcastRSS = async (podcastFeed: PodcastFeed): Promise<string> => {
  const { feedUrl, coverArtUrl, siteUrl, items } = await getPodcastFeedContents(podcastFeed, podcastFeed.maxEpisodes);
  const feed = new RSS({
    title: podcastFeed.title,
    description: podcastFeed.description,
    feed_url: feedUrl,
    site_url: siteUrl,
    image_url: coverArtUrl,
    language: "en",
    custom_namespaces: { itunes: ITUNES_NAMESPACE, podcast: PODCAST_NAMESPACE },
    custom_elements: [
      { "itunes:author": PODCAST_AUTHOR },
      { "itunes:owner": [{ "itunes:name": PODCAST_AUTHOR }, { "itunes:email": PODCAST_OWNER_EMAIL }] },
      { "itunes:image": { _attr: { href: coverArtUrl } } },
      { "itunes:category": { _attr: { text: "Technology" } } },
      { "itunes:category": [{ _attr: { text: "Society & Culture" } }, { "itunes:category": { _attr: { text: "Philosophy" } } }] },
      { "itunes:explicit": "false" },
      { "itunes:type": "episodic" },
      { "itunes:new-feed-url": feedUrl },
      { "podcast:guid": podcastFeed.showGuid },
      { "podcast:locked": [{ _attr: { owner: PODCAST_OWNER_EMAIL } }, "yes"] },
    ],
  });

  const rssItems = items.map(({ title, showNotes, authorNames, postUrl, feedEpisode: { post, episode, joinedFeedAt, guid } }) => ({
    title,
    description: showNotes,
    author: authorNames,
    date: joinedFeedAt,
    url: postUrl,
    guid,
    enclosure: { url: episode.audioUrl, size: episode.byteLength, type: NARRATION_AUDIO_CONTENT_TYPE },
    custom_elements: [
      { "itunes:author": authorNames },
      { "itunes:duration": Math.round(episode.durationMs / 1000) },
      { "itunes:episodeType": "full" },
      ...getEpisodeImageElements(post),
    ],
  }));

  return renderRssXml(feed, rssItems);
};

function formatEpisodeDuration(durationMs: number): string {
  const totalMinutes = Math.max(1, Math.round(durationMs / 60_000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours > 0 ? `${hours} hr ${minutes} min` : `${minutes} min`;
}

function getPodcastPageEpisode({ title, postUrl, feedEpisode: { episode, joinedFeedAt } }: PodcastFeedItem): string {
  return `
    <li>
      <a href="${escapeHtml(postUrl)}">${escapeHtml(title)}</a>
      <p class="details">${longDateFormat.format(joinedFeedAt)} · ${formatEpisodeDuration(episode.durationMs)}</p>
      <audio controls preload="none" src="${escapeHtml(episode.audioUrl)}"></audio>
    </li>`;
}

/**
 * What someone sees who opens a podcast feed's address in a browser, in place
 * of the feed itself, which a browser can only download: what the feed is,
 * how to subscribe to it, and its latest episodes.
 */
export const servePodcastFeedPage = async (podcastFeed: PodcastFeed): Promise<string> => {
  const { feedUrl, coverArtUrl, items } = await getPodcastFeedContents(podcastFeed, PODCAST_PAGE_EPISODES);
  const title = escapeHtml(podcastFeed.title);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <link rel="alternate" type="application/rss+xml" title="${title}" href="${escapeHtml(feedUrl)}">
  <style>
    :root { color-scheme: light dark; }
    body { margin: 0; font: 16px/1.5 system-ui, sans-serif; }
    main { max-width: 680px; margin: 0 auto; padding: 32px 16px; }
    header { display: flex; gap: 24px; align-items: flex-start; }
    header img { width: 144px; height: 144px; border-radius: 8px; flex-shrink: 0; }
    h1 { margin: 0 0 8px; font-size: 28px; line-height: 1.2; }
    h2 { margin: 40px 0 0; font-size: 20px; }
    p { margin: 8px 0; }
    code { overflow-wrap: anywhere; user-select: all; }
    ol { list-style: none; margin: 0; padding: 0; }
    li { padding: 16px 0; border-bottom: 1px solid color-mix(in srgb, currentColor 20%, transparent); }
    .details { margin: 2px 0 8px; opacity: 0.7; font-size: 14px; }
    audio { display: block; width: 100%; }
    @media (max-width: 480px) { header { flex-direction: column; } }
  </style>
</head>
<body>
  <main>
    <header>
      <img src="${escapeHtml(coverArtUrl)}" alt="">
      <div>
        <h1>${title}</h1>
        <p>${escapeHtml(podcastFeed.description)}</p>
        <p>This is a podcast feed. To subscribe, search for “${title}” in your podcast app, or give the app this address:</p>
        <p><code>${escapeHtml(feedUrl)}</code></p>
      </div>
    </header>
    <h2>Latest episodes</h2>
    <ol>${items.map(getPodcastPageEpisode).join("")}
    </ol>
  </main>
</body>
</html>
`;
};
