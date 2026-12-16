import type { NextRequest } from "next/server";

const truthyValues = new Set(["1", "true", "yes", "on"]);

export function parseBooleanParam(value: string | null): boolean {
  if (!value) return false;
  return truthyValues.has(value.toLowerCase());
}

/**
 * What a markdown response is for.
 *  - "agent": an AI agent reading the markdown API (the default). Onsite links
 *    point at the markdown API, and the output includes markdown API
 *    navigation and details like the voting system.
 *  - "forCopying": a user who will paste it elsewhere (eg the "Copy Markdown"
 *    menu item, which requests it with `?webLinks=1`). Onsite links point at
 *    the regular HTML pages and are absolute, and the agent-oriented content
 *    is omitted.
 */
export type MarkdownPurpose = "agent" | "forCopying";

export function getMarkdownPurpose(req: NextRequest): MarkdownPurpose {
  return parseBooleanParam(req.nextUrl.searchParams.get("webLinks")) ? "forCopying" : "agent";
}

export async function findPostByIdOrSlug(idOrSlug: string, db: ResolverContext): Promise<DbPost | null> {
  const byId = await db.loaders.Posts.load(idOrSlug);
  if (byId) return byId;
  const bySlug = await db.Posts.findOne({slug: idOrSlug});
  if (bySlug) db.loaders.Posts.prime(bySlug._id, bySlug);
  return bySlug;
}
