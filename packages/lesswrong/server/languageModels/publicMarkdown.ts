import type { ForumTypeString } from "@/lib/instanceSettings";
import { siteUrlSetting } from "@/lib/instanceSettings";
import { getMarkdownPathname } from "@/lib/routeChecks/markdownVersionRoutes";
import { classifyHost } from "@/lib/routeUtil";
import { combineUrls, getSiteUrl } from "@/lib/vulcan-lib/utils";

const MAX_PAGE_CHARACTERS = 60_000;

function parseOurUrl(urlOrPath: string, forumType: ForumTypeString): URL | null {
  const siteUrl = new URL(getSiteUrl(forumType));
  const hasScheme = /^[a-z]+:\/\//i.test(urlOrPath);
  const withScheme = hasScheme || urlOrPath.startsWith("/") ? urlOrPath : `https://${urlOrPath}`;
  try {
    const url = new URL(withScheme, siteUrl);
    const isOurs = url.host === siteUrl.host || classifyHost(url.host) !== "offsite";
    return isOurs ? url : null;
  } catch {
    return null;
  }
}

/**
 * The markdown API path for a LessWrong, Alignment Forum or mirror URL (with or
 * without its scheme), or for a site-relative path. Null if the URL is
 * someone else's or has no markdown version.
 */
export function getPublicMarkdownPath(urlOrPath: string, forumType: ForumTypeString): string | null {
  const url = parseOurUrl(urlOrPath.trim(), forumType);
  if (!url) {
    return null;
  }
  if (url.pathname.startsWith("/api/")) {
    return `${url.pathname}${url.search}`;
  }

  const markdownPathname = getMarkdownPathname(url.pathname);
  const commentId = url.searchParams.get("commentId");
  if (markdownPathname?.startsWith("/api/post/") && commentId) {
    return `${markdownPathname}/comments/${commentId}`;
  }
  return markdownPathname;
}

export async function fetchPublicMarkdown(markdownPath: string): Promise<string> {
  const response = await fetch(combineUrls(siteUrlSetting.get("LessWrong"), markdownPath), {
    headers: { Accept: "text/markdown" },
  });
  if (!response.ok) {
    throw new Error(`Fetching ${markdownPath} failed with status ${response.status}`);
  }
  const markdown = await response.text();
  return markdown.length > MAX_PAGE_CHARACTERS
    ? `${markdown.slice(0, MAX_PAGE_CHARACTERS)}\n\n[Truncated]`
    : markdown;
}
