import { podcastFeeds } from "@/server/narration/narrationEpisodes";
import { servePodcastRSS } from "@/server/rss";
import type { NextRequest } from "next/server";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ feedSlug: string }> }) {
  const { feedSlug } = await params;
  const podcastFeed = podcastFeeds.find(feed => feed.slug === feedSlug);
  if (!podcastFeed) {
    return new Response(`No podcast feed found with: slug=${feedSlug}`, { status: 404 });
  }

  return new Response(await servePodcastRSS(podcastFeed), {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Vercel-CDN-Cache-Control': 'max-age=600'
    },
  });
}
