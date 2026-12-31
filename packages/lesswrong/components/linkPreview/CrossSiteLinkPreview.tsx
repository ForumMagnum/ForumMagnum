"use client";

import React, { ReactNode, useEffect, useRef, useState } from "react";
import { useQuery } from "@/lib/crud/useQuery";
import classNames from "classnames";
import { gql } from "@/lib/generated/gql-codegen";
import { Card } from "@/components/widgets/Paper";
import { useHover } from "@/components/common/withHover";
import LWPopper from "@/components/common/LWPopper";
import AnalyticsTracker from "@/components/common/AnalyticsTracker";
import MoreVertIcon from "@/lib/vendor/@material-ui/icons/src/MoreVert";
import PopperCard from "@/components/common/PopperCard";
import LWClickAwayListener from "@/components/common/LWClickAwayListener";
import DropdownItem from "@/components/dropdowns/DropdownItem";
import { useCurrentUser } from "@/components/common/withUser";
import { userIsAdminOrMod } from "@/lib/vulcan-users/permissions";
import ContentStyles from "@/components/common/ContentStyles";
import CrossSiteLinkPreviewDebug from "@/components/linkPreview/CrossSiteLinkPreviewDebug";
import { useDialog } from "../common/withDialog";
import { DefaultPreview } from "./PostLinkPreview";
import XPostPreview from "./XPostPreview";
import { getXStatusId } from "@/lib/classifyLink";
import { Link } from "@/lib/reactRouterWrapper";

const NO_IMAGE_CARD_CLASSES = "relative w-[360px] max-w-[min(360px,90vw)] p-3";
const TITLE_ROW_CLASSES = "flex items-start justify-between gap-2";

function getDisplayTitle(title: string | null | undefined, href: string): string {
  return title || href;
}

type PreviewImageLayout = "banner" | "side";
const TOP_RIGHT_FLOAT_IMAGE_DOMAINS = new Set([
  "arxiv.org",
]);

interface SidePreviewSizing {
  cardStyle: React.CSSProperties,
  imageStyle: React.CSSProperties,
}

function clampNumber(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function getSidePreviewSizing(imageAspectRatio: number): SidePreviewSizing {
  const cardHeight = 250;
  const horizontalPadding = 24;
  const columnGap = 12;
  const textColumnMinWidth = 240;
  const imageWidth = clampNumber(cardHeight * imageAspectRatio, 140, 240);
  const cardWidth = clampNumber(horizontalPadding + columnGap + textColumnMinWidth + imageWidth, 420, 560);

  return {
    cardStyle: {
      width: cardWidth,
      maxWidth: "min(560px, 90vw)",
      height: cardHeight,
    },
    imageStyle: {
      width: imageWidth,
      height: "100%",
    },
  };
}

function getPreviewImageLayout(imageWidth: number | null | undefined, imageHeight: number | null | undefined): PreviewImageLayout {
  if (!imageWidth || !imageHeight || imageHeight <= 0) {
    return "banner";
  }
  const aspectRatio = imageWidth / imageHeight;
  if (aspectRatio >= 1.25) {
    return "banner";
  }
  return "side";
}

function shouldUseTopRightFloatImageLayout(href: string): boolean {
  try {
    const host = new URL(href).hostname.toLowerCase().replace(/^www\./, "");
    return TOP_RIGHT_FLOAT_IMAGE_DOMAINS.has(host);
  } catch {
    return false;
  }
}

const CrossSiteLinkPreviewQuery = gql(`
  query CrossSiteLinkPreviewWithImageDimensionsQuery($url: String!, $forceRefetch: Boolean) {
    crossSiteLinkPreview(url: $url, forceRefetch: $forceRefetch, includeDebug: false) {
      title
      imageUrl
      imageWidth
      imageHeight
      html
      error
      status
      fetchedAt
      nextRefreshAt
    }
  }
`);

export const CrossSiteLinkPreview = ({
  href,
  id,
  rel,
  className,
  children,
}: {
  href: string;
  id?: string;
  rel?: string;
  className?: string;
  children: ReactNode;
}) => {
  const currentUser = useCurrentUser();
  const canDebug = userIsAdminOrMod(currentUser);
  const [menuOpen, setMenuOpen] = useState(false);
  const [fallbackToDefaultPreview, setFallbackToDefaultPreview] = useState(false);
  const { openDialog } = useDialog();
  const menuAnchorRef = useRef<HTMLSpanElement | null>(null);
  const { eventHandlers, hover, anchorEl, forceUnHover } = useHover({
    eventProps: {
      pageElementContext: "linkPreview",
      hoverPreviewType: "CrossSiteLinkPreview",
      href,
      onsite: false,
    },
  });

  const queryResult = useQuery(CrossSiteLinkPreviewQuery, {
    variables: {
      url: href,
      forceRefetch: false,
    },
    skip: !hover,
    ssr: false,
    fetchPolicy: "cache-first",
  });
  const { data, loading, refetch } = queryResult;

  const previewData = data?.crossSiteLinkPreview;
  const previewHtml = previewData?.html;
  const isXPost = !!previewHtml && !!getXStatusId(new URL(href));
  const imageLayout = getPreviewImageLayout(previewData?.imageWidth, previewData?.imageHeight);
  const hasImage = !!previewData?.imageUrl;
  const useTopRightFloatImageLayout = hasImage && imageLayout === "banner" && shouldUseTopRightFloatImageLayout(href);
  const hasStructuredPreviewData = !!(previewData?.title || previewData?.html || previewData?.imageUrl);
  const showInlineError = !loading && !!previewData?.error && hasStructuredPreviewData;
  const shouldSwitchToDefaultPreview = !loading && !!previewData?.error && !hasStructuredPreviewData;

  useEffect(() => {
    setFallbackToDefaultPreview(false);
  }, [href]);

  useEffect(() => {
    if (shouldSwitchToDefaultPreview) {
      setFallbackToDefaultPreview(true);
    }
  }, [shouldSwitchToDefaultPreview]);

  if (fallbackToDefaultPreview) {
    return <DefaultPreview href={href} id={id} rel={rel} className={className}>
      {children}
    </DefaultPreview>;
  }

  const onForceRefetch = async () => {
    setMenuOpen(false);
    await refetch({
      url: href,
      forceRefetch: true,
    });
  };

  const onOpenDebugModal = () => {
    forceUnHover();
    openDialog({
      name: "CrossSiteLinkPreviewDebug",
      contents: ({onClose}) => <CrossSiteLinkPreviewDebug url={href} open={true} onClose={onClose} />,
    });
    setMenuOpen(false);
  };

  const debugMenu = canDebug ? (
    <span ref={menuAnchorRef}>
      <MoreVertIcon
        className="-mt-0.5 cursor-pointer text-grey-600"
        onClick={(ev) => {
          setMenuOpen((open) => !open)
          ev.stopPropagation();
          ev.preventDefault();
        }}
      />
    </span>
  ) : null;

  return (
    <AnalyticsTracker eventType="link" eventProps={{ to: href }}>
      <span {...eventHandlers}>
        <a href={href} id={id} rel={rel} className={className}>
          {children}
        </a>

        <LWPopper open={hover} anchorEl={anchorEl} placement="bottom-start" preventOverflowOnBothAxes={isXPost}>
          {isXPost && <XPostPreview html={previewHtml} imageUrl={previewData.imageUrl} debugMenu={debugMenu} />}
          {!isXPost && <Link to={href} id={id} rel={rel} className={classNames(
            // The popper card content is wrapped in a `<Link>` (an `<a>` tag) so the
            // whole card is clickable. The global `a:hover` rule applies
            // `opacity: 0.5`, which makes the entire card translucent when hovered
            // (except where `a:has(img):hover` happens to exempt it). Reset opacity
            // here so the card stays fully opaque on hover.
            "hover:opacity-100 active:opacity-100",
            className,
          )}>
            {previewData && !hasImage && <NoImageStyleCardContent href={href} previewData={previewData} debugMenu={debugMenu} />}
            {previewData && hasImage && imageLayout === "banner" && !useTopRightFloatImageLayout && (
              <BannerStyleCardContent href={href} previewData={previewData} debugMenu={debugMenu} />
            )}
            {previewData && hasImage && useTopRightFloatImageLayout && (
              <TopRightFloatImageStyleCardContent href={href} previewData={previewData} debugMenu={debugMenu} />
            )}
            {previewData && hasImage && imageLayout === "side" && <SideImageStyleCardContent href={href} previewData={previewData} debugMenu={debugMenu} />}

            {loading && <Card className={NO_IMAGE_CARD_CLASSES}>
              <div className="type-body2 text-dim45">
                Loading preview...
              </div>
            </Card>}
            {showInlineError && <Card className={NO_IMAGE_CARD_CLASSES}>
              <div className="type-body2 text-dim45">
                {previewData.error}
              </div>
            </Card>}
          </Link>}
        </LWPopper>

        {canDebug && <PopperCard
          open={menuOpen}
          anchorEl={menuAnchorRef.current}
          placement="bottom-end"
        >
          <LWClickAwayListener onClickAway={() => setMenuOpen(false)}>
            <DropdownItem
              title="Force refetch"
              icon="Autorenew"
              onClick={onForceRefetch}
            />
            <DropdownItem
              title="Open debug view"
              icon="Document"
              onClick={onOpenDebugModal}
            />
          </LWClickAwayListener>
        </PopperCard>}
      </span>
    </AnalyticsTracker>
  );
};

function NoImageStyleCardContent({previewData, href, debugMenu}: {
  previewData: CrossSiteLinkPreviewData
  href: string
  debugMenu: ReactNode
}) {
  return <Card className={NO_IMAGE_CARD_CLASSES}>
    <div className={TITLE_ROW_CLASSES}>
      <h3 className="m-0 type-body1 leading-[1.3] font-bold">
        {getDisplayTitle(previewData?.title, href)}
      </h3>
      {debugMenu}
    </div>

    {(previewData.html) && <ContentStyles
      contentType="comment"
      className="[&_p]:my-1"
    >
      <div dangerouslySetInnerHTML={{ __html: previewData.html }} />
    </ContentStyles>}
  </Card>
}

function BannerStyleCardContent({previewData, href, debugMenu}: {
  previewData: CrossSiteLinkPreviewData
  href: string
  debugMenu: ReactNode
}) {
  return <Card className="relative w-[360px] p-0">
    <img src={previewData.imageUrl!} alt="" className="max-h-[215px] w-full object-cover" />

    <div className="max-h-[300px] px-3 pt-1.5 pb-3">
      <div className={TITLE_ROW_CLASSES}>
        <h3 className="m-0 type-body1 leading-[1.3] font-bold">
          {getDisplayTitle(previewData?.title, href)}
        </h3>
        {debugMenu}
      </div>

      {(previewData.html) && <ContentStyles
        contentType="comment"
        className="max-h-40 overflow-hidden"
      >
        <div dangerouslySetInnerHTML={{ __html: previewData.html }} />
      </ContentStyles>}
    </div>
  </Card>
}

function SideImageStyleCardContent({previewData, href, debugMenu}: {
  previewData: CrossSiteLinkPreviewData
  href: string
  debugMenu: ReactNode
}) {
  const imageAspectRatio = previewData.imageWidth && previewData.imageHeight
    ? (previewData.imageWidth / previewData.imageHeight) : 1;
  const { cardStyle, imageStyle } = getSidePreviewSizing(imageAspectRatio);

  return <Card className="relative flex p-0" style={cardStyle}>
    <div className="m-3 overflow-hidden p-0">
      <div className={TITLE_ROW_CLASSES}>
        <h3 className="m-0 type-body1 leading-[1.3] font-bold">
          {getDisplayTitle(previewData?.title, href)}
        </h3>
        {debugMenu}
      </div>

      <div className="mt-2 flex items-start gap-3">
        {previewData?.html && (
          <ContentStyles
            contentType="comment"
            className="min-w-0 flex-1 [&_p]:my-1"
          >
            <div dangerouslySetInnerHTML={{ __html: previewData.html }} />
          </ContentStyles>
        )}
      </div>
    </div>
    <img src={previewData.imageUrl!} alt="" className="shrink-0 object-cover" style={imageStyle} />
  </Card>
}

function TopRightFloatImageStyleCardContent({previewData, href, debugMenu}: {
  previewData: CrossSiteLinkPreviewData
  href: string
  debugMenu: ReactNode
}) {
  return <Card className={NO_IMAGE_CARD_CLASSES}>
    <div className="max-h-[255px] overflow-hidden">
      <img src={previewData.imageUrl!} alt="" className="float-right mb-1.5 ml-2.5 w-[92px]" />

      <div className={TITLE_ROW_CLASSES}>
        <h3 className="m-0 type-body1 leading-[1.3] font-bold">
          {getDisplayTitle(previewData?.title, href)}
        </h3>
        {debugMenu}
      </div>

      {(previewData.html) && <ContentStyles
        contentType="comment"
        className="[&_p]:my-1"
      >
        <div dangerouslySetInnerHTML={{ __html: previewData.html }} />
      </ContentStyles>}
    </div>
  </Card>;
}

export default CrossSiteLinkPreview;

