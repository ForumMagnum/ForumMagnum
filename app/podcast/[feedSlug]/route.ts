import { createHash } from "crypto";
import { podcastFeeds } from "@/server/narration/narrationEpisodes";
import { servePodcastFeedPage, servePodcastRSS } from "@/server/rss";
import type { NextRequest } from "next/server";

/** What's served at a feed's address depends on whether a browser is opening it as a page */
const VARY_HEADER = "Sec-Fetch-Dest";

/**
 * Lets the CDN tell a podcast app that already has the feed that it hasn't
 * changed, rather than send it again: the CDN answers a request that names
 * the ETag of what it has cached with a 304. (So that's not done here, where
 * a 304 would give the CDN nothing to cache.) Weak, because the CDN
 * compresses what it sends, which makes it a different sequence of bytes.
 */
function getWeakEtag(body: string): string {
  return `W/"${createHash("sha1").update(body).digest("base64url")}"`;
}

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
  return new Response(feedXml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Vercel-CDN-Cache-Control": "max-age=600",
      "ETag": getWeakEtag(feedXml),
      "Vary": VARY_HEADER,
      // Lets podcast players that run in a browser, on other sites, read the feed
      "Access-Control-Allow-Origin": "*",
    },
  });
}
