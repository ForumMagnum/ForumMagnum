import { fetchRssFeedItems } from './fetchRssFeedItems';

export async function populateRawFeed(feed: CreateRSSFeedDataInput) {
  const url = feed.url;
  const currentPosts = await fetchRssFeedItems(url);
  feed.rawFeed = currentPosts;
  //eslint-disable-next-line no-console
  console.log("Imported new RSS feeds, set past posts to: ", feed.rawFeed);
  return feed;
}
