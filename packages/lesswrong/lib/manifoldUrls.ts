const NON_MARKET_PATH_PREFIXES = new Set([
  'admin', 'ai', 'api', 'browse', 'charity', 'dashboard', 'election', 'embed', 'group', 'leagues', 'link',
  'messages', 'news', 'post', 'prize', 'sports', 'topic', 'tv', 'yap',
]);

export function getManifoldEmbedUrl(url: URL): string | null {
  if (/^\/embed\/.+/.test(url.pathname)) {
    return url.href;
  }
  const [, username, marketSlug] = url.pathname.match(/^\/(\w+)\/([\w-]+)/) ?? [];
  if (!username || NON_MARKET_PATH_PREFIXES.has(username) || marketSlug === 'calibration') {
    return null;
  }
  return `https://manifold.markets/embed/${username}/${marketSlug}`;
}
