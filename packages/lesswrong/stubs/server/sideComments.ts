export function getPostPageContent() {
  throw new Error('getPostPageContent called on the client!');
}

export function getPostSideComments(post: DbPost, context: ResolverContext) {
  throw new Error('getPostSideComments called on the client!');
}
