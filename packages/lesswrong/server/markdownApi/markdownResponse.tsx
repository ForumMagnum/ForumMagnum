import type { ForumTypeString } from "@/lib/instanceSettings";
import React from "react";
import { htmlToMarkdown } from "../editor/conversionUtils";
import { renderToString } from "../emails/renderEmail";
import { NextResponse } from "next/server";
import { siteUrlSetting } from "@/lib/instanceSettings";
import { combineUrls } from "@/lib/vulcan-lib/utils";
import { makeMarkdownLinksAbsolute } from "./markdownLinks";

export const markdownClasses: Record<string, string> = {
  title: "markdown-title",
}

/**
 * Used in API endpoints to generate Markdown responses. Takes a React server
 * component tree, and renders it to Markdown. Elements in the provided tree
 * should not use any classes except those in `markdownClasses`.
 */
export async function markdownResponse(reactTree: React.ReactNode, forumType: ForumTypeString, options?: {
  /**
   * Markdown that a user will copy elsewhere (eg the "Copy Markdown" menu
   * item): make root-relative links absolute, and omit the markdown API
   * navigation footer that's meant for AI agents
   */
  forCopying?: boolean
}): Promise<Response> {
  const output = options?.forCopying
    ? makeMarkdownLinksAbsolute(await renderReactTreeToMarkdown(reactTree), forumType)
    : await renderReactToMarkdown(reactTree, forumType);
  return new NextResponse(output, { status: 200 });
}

async function renderReactTreeToMarkdown(reactTree: React.ReactNode): Promise<string> {
  const html = await renderToString(<div>{reactTree}</div>);
  return htmlToMarkdown(html);
}

export async function renderReactToMarkdown(reactTree: React.ReactNode, forumType: ForumTypeString): Promise<string> {
  return await renderReactTreeToMarkdown(<div>
    <div>{reactTree}</div>

    <h3>Navigation</h3>
    <ul>
      <li><a href={`${combineUrls(siteUrlSetting.get(forumType), "/api/home")}`}>Front page</a></li>
      <li><a href={`${combineUrls(siteUrlSetting.get(forumType), "/api/SKILL.md")}`}>Markdown API documentation</a></li>
    </ul>
  </div>);
}
