import FeedParser from 'feedparser';
import { fetchPublicUrl } from '../utils/fetchPublicUrl';

// feedparser is pinned to an old version because 2.5.0 and later rewrite links
// within a post (eg to a footnote, "#fn1") into absolute URLs, which breaks
// them when the post is imported.
function parseRssFeed(xml: string): Promise<FeedParser.Item[]> {
  return new Promise((resolve, reject) => {
    const items: FeedParser.Item[] = [];
    const feedParser = new FeedParser({});
    feedParser.on('error', reject);
    feedParser.on('data', (item: FeedParser.Item) => items.push(item));
    feedParser.on('end', () => resolve(items));
    feedParser.end(xml);
  });
}

export async function fetchRssFeedItems(url: string): Promise<FeedParser.Item[]> {
  const response = await fetchPublicUrl(url);
  if (!response.ok) {
    throw new Error(`Fetching RSS feed ${url} failed with status ${response.status}`);
  }
  return parseRssFeed(await response.text());
}
