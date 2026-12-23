import type { NextRequest } from "next/server";

const truthyValues = new Set(["1", "true", "yes", "on"]);

export function parseBooleanParam(value: string | null): boolean {
  if (!value) return false;
  return truthyValues.has(value.toLowerCase());
}

export function parsePageParam(value: string | null): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return parsed > 0 ? parsed : 0;
}

/**
 * ChatGPT's browsing tool can follow links in a text/markdown page, but not in
 * a text/plain one, which is the default for a Response with a string body.
 */
export function createMarkdownResponse(markdown: string, status = 200): Response {
  return new Response(markdown, {
    status,
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
}

/**
 * What a markdown response is for.
 *  - "agent": an AI agent reading the markdown API (the default). Onsite links
 *    point at the markdown API, and the output includes markdown API
 *    navigation and details like the voting system.
 *  - "forCopying": a user who will paste it elsewhere (eg the "Copy Markdown"
 *    menu item, which requests it with `?webLinks=1`). Onsite links point at
 *    the regular HTML pages, and the agent-oriented content is omitted.
 */
export type MarkdownPurpose = "agent" | "forCopying";

export function getMarkdownPurpose(req: NextRequest): MarkdownPurpose {
  return parseBooleanParam(req.nextUrl.searchParams.get("webLinks")) ? "forCopying" : "agent";
}

export async function findPostByIdOrSlug(idOrSlug: string, resolverContext: ResolverContext): Promise<DbPost> {
  const [byId, bySlug] = await Promise.all([
    resolverContext.loaders.Posts.load(idOrSlug),
    resolverContext.Posts.findOne({slug: idOrSlug}),
  ]);
  if (bySlug) {
    resolverContext.loaders.Posts.prime(idOrSlug, bySlug);
  }
  return byId ?? bySlug;
}
