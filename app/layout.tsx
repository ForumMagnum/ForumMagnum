import "@/components/momentjs";
import "@/themes/tailwind.css";

import React, { Suspense } from "react";
import ClientAppGenerator from "@/components/layout/ClientAppGenerator";
import { cookies } from "next/headers";
import ClientIDAssigner from "@/components/analytics/ClientIDAssigner";
import { TIMEZONE_COOKIE } from "@/lib/cookies/cookies";
import { SharedScripts } from "@/components/next/SharedScripts";
import { getDefaultMetadata } from "@/server/pageMetadata/sharedMetadata";
import type { Metadata } from "next";
import { BodyWithBackgroundColor } from "@/components/layout/PageBackgroundWrapper";
import PageBackgroundColorSwitcher from "@/components/layout/PageBackgroundColorSwitcher";
import { getForumTypeForPage } from "@/server/utils/pageUtil";
import { faviconUrlSetting } from "@/lib/instanceSettings";
import { SpriteUse } from "@/components/icons/SpriteUse";

export async function generateMetadata(): Promise<Metadata> {
  return getDefaultMetadata();
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html>
      <head>
        {/* Keep the JSS markers outside Suspense so streamed styles inserted
            between them are preserved during hydration. */}
        <SharedScripts/>
        <Suspense>
          <ForumFavicon/>
        </Suspense>
      </head>
      <BodyWithBackgroundColor>
        {/* Starts loading the icon sprites before any visible icon has streamed
            in. This isn't a <link rel="preload"> because Safari doesn't reuse
            those for <use>, and would download the file twice. */}
        <svg className="hidden"><SpriteUse name="arrow"/></svg>
        <ClientIDAssigner/>
        <Suspense>
          <PageBackgroundColorSwitcher/>
        </Suspense>
        {/* Everything outside this boundary is the static shell: it's
            prerendered once at build time and sent to every visitor before
            the server has looked at the request, so the same bytes go to
            LessWrong and the Alignment Forum. Nothing out there can depend
            on forum type (or anything else about the request) unless an
            inline script works it out again in the browser. If something
            outside the boundary reads request data, the shell silently
            becomes empty, and the only sign is that `next build` lists
            routes as ƒ (Dynamic) that it used to list as ◐ (Partial
            Prerender). */}
        <Suspense>
          <ClientAppGeneratorWithRequestId>
            {children}
          </ClientAppGeneratorWithRequestId>
        </Suspense>
      </BodyWithBackgroundColor>
    </html>
  );
}

async function ForumFavicon() {
  const forumType = await getForumTypeForPage();
  return <link rel="icon" href={faviconUrlSetting.get(forumType)}/>;
}

const ClientAppGeneratorWithRequestId = async ({ children }: {
  children: React.ReactNode,
}) => {
  const { getRequestIdForServerComponentOrGenerateMetadata } = await import("@/server/rendering/requestId");
  const requestId = await getRequestIdForServerComponentOrGenerateMetadata();
  const [forumType, cookieStore] = await Promise.all([getForumTypeForPage(), cookies()]);
  // Passed down explicitly so that the client hydrates with the timezone this
  // render used, even if the browser's own cookie differs from what the server
  // received (as it does for pages served from the CDN cache).
  const ssrTimezone = cookieStore.get(TIMEZONE_COOKIE)?.value ?? null;

  return <ClientAppGenerator abTestGroupsUsed={{}} requestId={requestId} forumType={forumType} ssrTimezone={ssrTimezone}>
    {children}
  </ClientAppGenerator>
}
