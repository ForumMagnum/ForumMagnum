import { researchApiEnabled } from "@/server/reading/guide";
import { getForumTypeForRequest } from "@/server/utils/requestUtil";
import { forumTitleSetting, taglineSetting } from "@/lib/instanceSettings";
import { getSiteUrlFromReq } from "@/server/utils/getSiteUrl";
import type { NextRequest } from "next/server";

interface LlmsTxtParams {
  siteName: string
  tagline: string
  urlPrefix: string
}

const llmsTxtMarkdown = ({ siteName, tagline, urlPrefix }: LlmsTxtParams) => `# ${siteName}

> ${tagline}

Most pages on ${siteName} have a Markdown version that is more friendly to AI
agents than the HTML version. Routes starting with /api/ return Markdown or
JSON. For other routes, request the Markdown version with an
\`Accept: text/markdown\` header or a \`?format=markdown\` query parameter.

The full API documentation, including how to help a user review or edit a
post draft they have shared with you, is at ${urlPrefix}/api/SKILL.md (also
available as ${urlPrefix}/llms-full.txt). To report bugs or gaps in the agent
API, POST to ${urlPrefix}/api/agent/feedback as described there.

## Docs
${researchApiEnabled() ? `
- [Public research API](${urlPrefix}/api/SKILL.md#public-research-with-json) for JSON search, document reads, discussions and citations. Use your own stable caller label on /api/v1/ and /api/mcp requests.
` : ""}- [Markdown API documentation](${urlPrefix}/api/SKILL.md): Routes for reading posts, comments, tags, users and sequences, and the API for commenting on and editing shared drafts
- [About](${urlPrefix}/api/about): What this site is and what it's for
- [FAQ](${urlPrefix}/api/faq): Frequently asked questions about the site
- [Policy for LLM writing](${urlPrefix}/api/post/KXujJjnmP85u8eM6B): Rules for posting AI-generated or AI-assisted content

## Content

- [Home](${urlPrefix}/api/home): Front page post list
- [Latest](${urlPrefix}/api/latest): Latest posts
- [Recent](${urlPrefix}/api/recent): Recently active posts
- [Curated](${urlPrefix}/api/curated): Posts curated by the moderators
- [Search](${urlPrefix}/api/search): Search documentation; add \`?search=...\` for results
- [Community](${urlPrefix}/api/community): In-person events and groups; add \`?lat=..&lng=..\` for nearby ones

## Optional

- [Rationality: A-Z](${urlPrefix}/api/rationality): The Sequences
- [The Codex](${urlPrefix}/api/codex): Essays by Scott Alexander
- [Harry Potter and the Methods of Rationality](${urlPrefix}/api/hpmor): HPMOR
`;

export function GET(req: NextRequest) {
  const forumType = getForumTypeForRequest(req);
  const markdown = llmsTxtMarkdown({
    siteName: forumTitleSetting.get(forumType),
    tagline: taglineSetting.get(forumType),
    urlPrefix: getSiteUrlFromReq(req),
  });
  return new Response(markdown);
}
