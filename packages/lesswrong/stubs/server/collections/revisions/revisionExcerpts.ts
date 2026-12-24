export function getLatestContentsWithHtmlHead(document: { contents_latest: string | null }, context: ResolverContext): Promise<DbRevision | null> {
  throw new Error("getLatestContentsWithHtmlHead called on the client!");
}

export function getPostContentsExcerpt(post: DbPost, args: { version?: string }, context: ResolverContext): Promise<DbRevision | null> {
  throw new Error("getPostContentsExcerpt called on the client!");
}
