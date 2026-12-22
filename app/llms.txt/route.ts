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

There is also keyword search at ${urlPrefix}/api/search, and a public GraphQL
API at ${urlPrefix}/graphql for lists such as everything an author has written.
${urlPrefix}/api/SKILL.md documents all of these, with example queries. No
account or key is needed. To report bugs or gaps in the agent API, POST to
${urlPrefix}/api/agent/feedback as described there.

## Docs

- [Reading, searching and querying](${urlPrefix}/api/SKILL.md): Markdown routes, search, and GraphQL examples
- [Helping with a draft](${urlPrefix}/api/EDITOR_API_AND_GUIDELINES.md): The API for commenting on and editing a post draft that a user has shared with you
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
