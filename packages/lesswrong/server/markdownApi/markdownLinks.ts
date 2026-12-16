import type { ForumTypeString } from '@/lib/instanceSettings';
import { classifyHost } from '@/lib/classifyLink';
import { parseDocumentUrl } from '@/lib/routeChecks/documentUrl';
import { getMarkdownPathname } from '@/lib/routeChecks/markdownVersionRoutes';
import { getUrlClass } from '../utils/getUrlClass';
import { getSiteUrl, makeAbsolute } from '@/lib/vulcan-lib/utils';

function tryParseUrl(link: string, base: string) {
  const URLClass = getUrlClass();
  try {
    return new URLClass(link, base);
  } catch {
    return null;
  }
}

export function linkToMarkdownApiLink(link: string, forumType: ForumTypeString): string {
  if (link.startsWith("#") || link.startsWith("?")) return link;
  const site = getSiteUrl(forumType);
  const linkTargetAbsolute = tryParseUrl(link, site);
  // Malformed links (eg an empty `https://` href) can't be rewritten; leave
  // them as-is rather than failing the whole document.
  if (!linkTargetAbsolute) return link;
  if (linkTargetAbsolute.username || linkTargetAbsolute.password || !["http:", "https:"].includes(linkTargetAbsolute.protocol)) return link;
  if (classifyHost(linkTargetAbsolute.host) === "offsite" && linkTargetAbsolute.origin !== new URL(site).origin) return link;

  const onsiteUrl = linkTargetAbsolute.pathname + linkTargetAbsolute.search + linkTargetAbsolute.hash;
  const doc = parseDocumentUrl(onsiteUrl);
  if (doc?.commentId && doc.collectionName === "Posts") {
    const post = doc.objectID ?? doc.idOrSlug ?? doc.slug;
    if (post) {
      const params = linkTargetAbsolute.searchParams;
      params.delete("commentId");
      const fragment = linkTargetAbsolute.hash === `#${doc.commentId}` ? "" : linkTargetAbsolute.hash;
      return `/api/post/${post}/comments/${doc.commentId}${linkTargetAbsolute.search}${fragment}`;
    }
  }
  const markdownPath = getMarkdownPathname(linkTargetAbsolute.pathname);
  if (markdownPath) {
    return `${markdownPath}${linkTargetAbsolute.search}${linkTargetAbsolute.hash}`;
  }

  return onsiteUrl;
}

const MARKDOWN_INLINE_LINK_REGEX = /\]\(\s*<?([^\s)>]+)>?(?:\s+"[^"]*")?\s*\)/g;
const MARKDOWN_REFERENCE_LINK_REGEX = /^\s*\[[^\]]+\]:\s*<?(\S+?)>?(?:\s+["'(].*)?$/gm;
const MARKDOWN_AUTOLINK_REGEX = /<((?:https?:\/\/)[^>]+)>/g;

const collectMarkdownUrls = (markdown: string): Set<string> => {
  const urls = new Set<string>();
  let match: RegExpExecArray | null;

  MARKDOWN_INLINE_LINK_REGEX.lastIndex = 0;
  while ((match = MARKDOWN_INLINE_LINK_REGEX.exec(markdown)) !== null) {
    urls.add(match[1]);
  }

  MARKDOWN_REFERENCE_LINK_REGEX.lastIndex = 0;
  while ((match = MARKDOWN_REFERENCE_LINK_REGEX.exec(markdown)) !== null) {
    urls.add(match[1]);
  }

  MARKDOWN_AUTOLINK_REGEX.lastIndex = 0;
  while ((match = MARKDOWN_AUTOLINK_REGEX.exec(markdown)) !== null) {
    urls.add(match[1]);
  }

  return urls;
};

const replaceMarkdownUrls = (markdown: string, replacements: Map<string, string>): string => {
  if (replacements.size === 0) return markdown;

  let output = markdown.replace(MARKDOWN_INLINE_LINK_REGEX, (match, url) => {
    const replacement = replacements.get(url);
    return replacement ? match.replace(url, replacement) : match;
  });

  output = output.replace(MARKDOWN_REFERENCE_LINK_REGEX, (match, url) => {
    const replacement = replacements.get(url);
    return replacement ? match.replace(url, replacement) : match;
  });

  output = output.replace(MARKDOWN_AUTOLINK_REGEX, (match, url) => {
    const replacement = replacements.get(url);
    return replacement ? match.replace(url, replacement) : match;
  });

  return output;
};

export const rewritePostLinksForAgentMarkdown = async (
  markdown: string,
  context: Pick<ResolverContext, "forumType">
): Promise<string> => {
  const urls = Array.from(collectMarkdownUrls(markdown));
  const replacements = new Map<string, string>(urls.map(url => [url, linkToMarkdownApiLink(url, context.forumType)]));
  return replaceMarkdownUrls(markdown, replacements);
};

/**
 * Used for markdown that a user requested through the UI (eg the "Copy
 * Markdown" menu item), rather than markdown for AI agents: onsite links stay
 * pointed at the regular HTML pages, but root-relative links are made absolute
 * so they still work after being pasted somewhere else.
 */
export const makeMarkdownLinksAbsolute = (markdown: string, forumType: ForumTypeString): string => {
  const urls = Array.from(collectMarkdownUrls(markdown));
  const replacements = new Map<string, string>(urls
    .filter(url => url.startsWith("/") && !url.startsWith("//"))
    .map(url => [url, makeAbsolute(url, forumType)])
  );
  return replaceMarkdownUrls(markdown, replacements);
};
