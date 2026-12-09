import { createAnonymousContext } from "./vulcan-lib/createContexts";
import { getForumTypeForRequest } from "./utils/requestUtil";
import RSS from 'rss';
import { Comments } from '../server/collections/comments/collection';
import { commentGetAbsolutePageUrlFromDB } from '../lib/collections/comments/helpers';
import { postGetAbsolutePageUrl } from '../lib/collections/posts/helpers';
import { forumTitleSetting, siteUrlSetting, taglineSetting } from '../lib/instanceSettings';
import { rssTermsToUrl, RSSTerms } from '../lib/rss_urls';
import { accessFilterMultiple } from '../lib/utils/schemaUtils';
import { getCommentParentTitle } from '@/lib/notificationDataHelpers';
import { asyncForeachSequential } from '../lib/utils/asyncUtils';
import { viewTermsToQuery } from '../lib/utils/viewUtils';
import { fetchFragment } from './fetchFragment';
import { performQueryFromViewParameters } from './resolvers/defaultResolvers';
import { PostsViews } from '@/lib/collections/posts/views';
import { CommentsViews } from '@/lib/collections/comments/views';
import { PostsRSSFeed } from '@/lib/collections/posts/fragments';
import { camelCaseify, combineUrls } from '@/lib/vulcan-lib/utils';
import { highlightFromHTML, splitOutStyleElements } from '@/lib/editor/ellipsize';
import { htmlToTextDefault } from '@/lib/htmlToText';
import { userGetDisplayName } from '@/lib/collections/users/helpers';
import { escapeHtml } from '@/lib/utils/sanitize';
import { restoreTexInRenderedMath } from './editor/conversionUtils';
import { NARRATION_AUDIO_CONTENT_TYPE } from './narration/elevenLabs';
import { getPodcastFeedEpisodes, getPodcastFeedPath, type PodcastFeed, type PodcastFeedEpisode } from './narration/narrationEpisodes';
import { ANONYMOUS_AUTHOR_NAME, getPublicByline } from './narration/narrationGeneration';
import type { NextRequest } from 'next/server';

const ITUNES_NAMESPACE = "http://www.itunes.com/dtds/podcast-1.0.dtd";
const PODCAST_AUTHOR = "LessWrong";
/** Podcast directories write to this address to check that whoever claims one of our shows owns it */
const PODCAST_OWNER_EMAIL = "team@lesswrong.com";
/** As many as the feeds that Type III Audio published for us had */
const PODCAST_FEED_MAX_EPISODES = 250;

const bylineFormat = new Intl.ListFormat("en", { style: "long", type: "conjunction" });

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

  const postsCursor = await fetchFragment({
    collectionName: "Posts",
    fragmentDoc: PostsRSSFeed,
    currentUser: null,
    context,
    selector: parameters.selector,
    options: parameters.options,
    syntheticFields: parameters.syntheticFields,
  });

  await asyncForeachSequential(postsCursor, async (post: PostsRSSFeed) => {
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

    let date = (viewDate > thresholdDate) ? viewDate : thresholdDate;

    const postLink = `<a href="${postGetAbsolutePageUrl(post, context.forumType)}#comments">Discuss</a>`;
    const feedItem: any = {
      title: post.title,
      description: `${(post.contents && post.contents.html) || ""}<br/><br/>${postLink}`,
      // LESSWRONG - changed how author is set for RSS because
      // LessWrong posts don't reliably have post.author defined.
      //author: post.author,
      author: post.user?.displayName ?? "[anonymous]",
      // LESSWRONG - this was added to handle karmaThresholds
      // date: post.postedAt
      date: date,
      guid: post._id,
      url: postGetAbsolutePageUrl(post, context.forumType)
    };

    feed.item(feedItem);
  });

  return removeXmlInvalidCharacters(feed.xml());
};

export const serveCommentRSS = async (terms: RSSTerms, req: NextRequest) => {
  const context = createAnonymousContext({forumType: getForumTypeForRequest(req)});
  const url = rssTermsToUrl(terms, context.forumType);
  const feed = new RSS(getMeta(url, context));

  const parameters = await viewTermsToQuery(CommentsViews, terms, undefined, context);
  parameters.options.limit = 50;
  const comments = await performQueryFromViewParameters(Comments, {view: terms.view}, parameters);
  const restrictedComments = await accessFilterMultiple(null, 'Comments', comments, context) as DbComment[];

  await asyncForeachSequential(restrictedComments, async (comment) => {
    const url = await commentGetAbsolutePageUrlFromDB(comment, context);
    const parentTitle = await getCommentParentTitle(comment, context)
    feed.item({
     title: 'Comment on ' + parentTitle,
     description: `${comment.contents && comment.contents.html}</br></br><a href='${url}'>Discuss</a>`,
     author: comment.author ?? undefined,
     date: comment.postedAt,
     url: url,
     guid: comment._id
    });
  });

  return removeXmlInvalidCharacters(feed.xml());
};

/**
 * What a podcast app shows about an episode: the start of the post, and a
 * link to it. The start is plain paragraphs of text, because apps display
 * little other markup, and a post's own markup can be many times the size of
 * its text. Equations, which are drawn with CSS and have no text, are given
 * as the TeX that they were written in.
 */
function getEpisodeShowNotes(postHtml: string, postUrl: string): string {
  const { htmlWithoutStyles } = splitOutStyleElements(restoreTexInRenderedMath(postHtml));
  const excerptText = htmlToTextDefault(highlightFromHTML(htmlWithoutStyles));
  const paragraphs = excerptText.split(/\n{2,}/).map(paragraph => paragraph.trim()).filter(paragraph => paragraph);
  const paragraphElements = paragraphs.map(paragraph => `<p>${escapeHtml(paragraph).replace(/\n/g, "<br/>")}</p>`);
  return [...paragraphElements, `<p><a href="${postUrl}">Read this post on LessWrong</a></p>`].join("");
}

async function getPodcastFeedItem({ post, episode, joinedFeedAt }: PodcastFeedEpisode, context: ResolverContext) {
  const [byline, latestRevision] = await Promise.all([
    getPublicByline(post, context),
    post.contents_latest ? context.loaders.Revisions.load(post.contents_latest) : null,
  ]);
  const authorNames = bylineFormat.format(byline.map(author => userGetDisplayName(author, context.forumType) || ANONYMOUS_AUTHOR_NAME));
  const postUrl = postGetAbsolutePageUrl(post, context.forumType);
  return {
    title: `“${post.title}” by ${authorNames}`,
    description: getEpisodeShowNotes(latestRevision?.html ?? "", postUrl),
    author: authorNames,
    date: joinedFeedAt,
    url: postUrl,
    guid: episode.type3EpisodeGuid ?? post._id,
    enclosure: { url: episode.audioUrl, size: episode.byteLength, type: NARRATION_AUDIO_CONTENT_TYPE },
    custom_elements: [
      { "itunes:author": authorNames },
      { "itunes:duration": Math.round(episode.durationMs / 1000) },
      { "itunes:episodeType": "full" },
    ],
  };
}

/**
 * A podcast feed of narrated posts. Both sites serve the same feeds, which
 * are LessWrong's.
 *
 * A podcast app that was subscribed to the feed that Type III Audio published
 * gets here by a redirect from that feed's address. The itunes:new-feed-url
 * element is what tells Apple Podcasts to keep the address it was sent on to.
 */
export const servePodcastRSS = async (podcastFeed: PodcastFeed): Promise<string> => {
  const context = createAnonymousContext({ forumType: "LessWrong" });
  const siteUrl = siteUrlSetting.get(context);
  const feedUrl = combineUrls(siteUrl, getPodcastFeedPath(podcastFeed));
  const coverArtUrl = combineUrls(siteUrl, podcastFeed.coverArtPath);
  const feed = new RSS({
    title: podcastFeed.title,
    description: podcastFeed.description,
    feed_url: feedUrl,
    site_url: siteUrl,
    image_url: coverArtUrl,
    language: "en",
    custom_namespaces: { itunes: ITUNES_NAMESPACE },
    custom_elements: [
      { "itunes:author": PODCAST_AUTHOR },
      { "itunes:owner": [{ "itunes:name": PODCAST_AUTHOR }, { "itunes:email": PODCAST_OWNER_EMAIL }] },
      { "itunes:image": { _attr: { href: coverArtUrl } } },
      { "itunes:category": { _attr: { text: "Technology" } } },
      { "itunes:category": [{ _attr: { text: "Society & Culture" } }, { "itunes:category": { _attr: { text: "Philosophy" } } }] },
      { "itunes:explicit": "false" },
      { "itunes:type": "episodic" },
      { "itunes:new-feed-url": feedUrl },
    ],
  });

  const episodes = await getPodcastFeedEpisodes(podcastFeed, PODCAST_FEED_MAX_EPISODES, context);
  const items = await Promise.all(episodes.map(episode => getPodcastFeedItem(episode, context)));
  items.forEach(item => feed.item(item));

  return removeXmlInvalidCharacters(feed.xml());
};
