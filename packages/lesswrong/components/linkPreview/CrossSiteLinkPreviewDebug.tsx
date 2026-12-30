"use client";

import React from "react";
import { useQuery } from "@/lib/crud/useQuery";
import LWDialog from "@/components/common/LWDialog";
import ContentStyles from "@/components/common/ContentStyles";
import { gql } from "@/lib/generated/gql-codegen";
import XPostPreview from "./XPostPreview";
import { getXStatusId } from "@/lib/classifyLink";

const DEBUG_BLOCK_CLASSES = "mb-3 [&_pre]:m-0 [&_pre]:max-h-[220px] [&_pre]:overflow-y-auto [&_pre]:bg-grey-alpha/5 [&_pre]:p-2 [&_pre]:text-[0.82rem] [&_pre]:wrap-anywhere [&_pre]:whitespace-pre-wrap [&>strong]:mb-1.5 [&>strong]:block";

function getDebugBlockValue(value: string | null | undefined): string {
  return value || "(not found)";
}

const CrossSiteLinkPreviewDebugQuery = gql(`
  query CrossSiteLinkPreviewDebugQuery($url: String!, $forceRefetch: Boolean) {
    crossSiteLinkPreview(url: $url, forceRefetch: $forceRefetch, includeDebug: true) {
      title
      imageUrl
      imageWidth
      imageHeight
      html
      error
      status
      fetchedAt
      nextRefreshAt
      debugTitleSource
      debugImageSource
      debugHtmlSource
    }
  }
`);

const CrossSiteLinkPreviewDebugContent = ({ url }: { url: string }) => {
  const { data, loading } = useQuery(CrossSiteLinkPreviewDebugQuery, {
    variables: {
      url,
    },
    ssr: false,
    fetchPolicy: "cache-and-network",
  });
  const { data: fullPreviewData } = useQuery(CrossSiteLinkPreviewDebugQuery, {
    variables: {
      url,
      forceRefetch: false,
    },
    ssr: false,
    fetchPolicy: "cache-and-network",
  });

  const previewData = data?.crossSiteLinkPreview;
  const fullPreview = fullPreviewData?.crossSiteLinkPreview;
  const previewHtml = fullPreview?.html;
  const title = previewData?.title || url;

  return (
    <div className="p-4">
      <h2 className="type-display1 mt-0 mb-2">Link Preview Debug</h2>
      <div className="mb-3 type-body2 text-dim45">
        {loading ? "Loading debug data..." : `Title: ${title}`}
      </div>
      {!loading && (
        <div className="mb-3 type-body2 text-dim45">
          Status: {previewData?.status || "unknown"}
          {previewData?.error ? ` | Error: ${previewData.error}` : ""}
        </div>
      )}
      <div className={DEBUG_BLOCK_CLASSES}>
        <strong>Title Source</strong>
        <pre>{loading ? "Loading..." : getDebugBlockValue(previewData?.debugTitleSource)}</pre>
      </div>
      <div className={DEBUG_BLOCK_CLASSES}>
        <strong>Image Source</strong>
        <pre>{loading ? "Loading..." : getDebugBlockValue(previewData?.debugImageSource)}</pre>
      </div>
      <div className={DEBUG_BLOCK_CLASSES}>
        <strong>Description Source</strong>
        <pre>{loading ? "Loading..." : getDebugBlockValue(previewData?.debugHtmlSource)}</pre>
      </div>
      <div className={DEBUG_BLOCK_CLASSES}>
        <strong>Rendered Description HTML</strong>
        <pre>{loading ? "Loading..." : getDebugBlockValue(previewHtml)}</pre>
      </div>
      {previewHtml && (
        <div className={DEBUG_BLOCK_CLASSES}>
          <strong>Rendered Preview</strong>
          {getXStatusId(new URL(url)) ? (
            <XPostPreview html={previewHtml} imageUrl={fullPreview.imageUrl} />
          ) : (
            <ContentStyles contentType="comment" className="mt-2 [&_p]:my-1">
              <div dangerouslySetInnerHTML={{ __html: previewHtml }} />
            </ContentStyles>
          )}
        </div>
      )}
    </div>
  );
};

const CrossSiteLinkPreviewDebug = ({
  url,
  open,
  onClose,
  inline = false,
}: {
  url: string;
  open?: boolean;
  onClose?: () => void;
  inline?: boolean;
}) => {
  if (inline) {
    return <CrossSiteLinkPreviewDebugContent url={url} />;
  }

  return (
    <LWDialog open={!!open} onClose={onClose} paperClassName="w-[860px] max-w-[min(860px,96vw)]">
      <CrossSiteLinkPreviewDebugContent url={url} />
    </LWDialog>
  );
};

export default CrossSiteLinkPreviewDebug;

