import type { NextRequest } from 'next/server';
import { legacyWikiPageTagSlugs } from './legacyWikiPageTagSlugs';
import { LEGACY_WIKI_HOSTNAME } from './redirects';

// Imported by middleware.ts; keep free of heavy or node-only dependencies.

const LEGACY_WIKI_ARCHIVE_ORIGIN = 'https://old-wiki.lesswrong.com';
const TAG_PAGES_URL = 'https://www.lesswrong.com/w';
const LEGACY_WIKI_IMAGES_URL = 'https://vrj6mt0e1jsqxnum.public.blob.vercel-storage.com/legacy-wiki/images';

// Matches how the middleware matcher's `host` condition reads the hostname.
function getRequestHostname(request: NextRequest): string | undefined {
  return request.headers.get('host')?.split(':', 1)[0].toLowerCase();
}

function stripPathPrefix(pathname: string, prefix: string): string | null {
  return pathname.startsWith(prefix) ? pathname.slice(prefix.length) : null;
}

function getTagSlugForWikiPage(encodedTitle: string): string | undefined {
  try {
    return legacyWikiPageTagSlugs.get(decodeURIComponent(encodedTitle).toLowerCase());
  } catch {
    return undefined;
  }
}

/**
 * Where a request to wiki.lesswrong.com should be redirected, or null if the
 * request is for some other domain. That domain was the MediaWiki instance
 * LessWrong had before tags, and nothing is served on it anymore: pages that
 * were imported as tags go to the tag, uploaded files go to the copy of them
 * in blob storage, and everything else goes to old-wiki.lesswrong.com, a
 * read-only archive of the wiki that still has every page.
 */
export function getLegacyWikiRedirectUrl(request: NextRequest): string | null {
  if (getRequestHostname(request) !== LEGACY_WIKI_HOSTNAME) {
    return null;
  }
  const { pathname, search } = request.nextUrl;

  const imagePath = stripPathPrefix(pathname, '/images/') ?? stripPathPrefix(pathname, '/mediawiki/images/');
  if (imagePath !== null) {
    return `${LEGACY_WIKI_IMAGES_URL}/${imagePath}`;
  }

  const encodedPageTitle = stripPathPrefix(pathname, '/wiki/');
  const tagSlug = encodedPageTitle === null ? undefined : getTagSlugForWikiPage(encodedPageTitle);
  if (tagSlug) {
    return `${TAG_PAGES_URL}/${tagSlug}`;
  }

  return `${LEGACY_WIKI_ARCHIVE_ORIGIN}${pathname}${search}`;
}
