import { podcastFeeds } from "@/server/narration/narrationEpisodes";
import { createRssResponse, servePodcastFeedPage, servePodcastRSS } from "@/server/rss";
import type { NextRequest } from "next/server";

/** What's served at a feed's address depends on whether a browser is opening it as a page */
const VARY_HEADER = "Sec-Fetch-Dest";

export async function GET(req: NextRequest, { params }: { params: Promise<{ feedSlug: string }> }) {
  const { feedSlug } = await params;
  const podcastFeed = podcastFeeds.find(feed => feed.slug === feedSlug);
  if (!podcastFeed) {
    return new Response(`No podcast feed found with: slug=${feedSlug}`, { status: 404 });
  }

  // A browser would only download the feed, so someone who opens its address
  // gets a page about it instead. This is never cached by the CDN: if the CDN
  // didn't keep the page apart from the feed, as the Vary header asks it to,
  // it would send podcast apps the page.
  if (req.headers.get("sec-fetch-dest") === "document") {
    return new Response(await servePodcastFeedPage(podcastFeed), {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "private, no-store",
        "Vary": VARY_HEADER,
      },
    });
  }

  const feedXml = await servePodcastRSS(podcastFeed);
  return createRssResponse(feedXml, {
    "Vary": VARY_HEADER,
    // Lets podcast players that run in a browser, on other sites, read the feed
    "Access-Control-Allow-Origin": "*",
  });
}
