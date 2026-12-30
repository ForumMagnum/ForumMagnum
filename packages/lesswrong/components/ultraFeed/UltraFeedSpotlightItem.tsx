import classNames from 'classnames';
import React, { useRef, useEffect, useState, useMemo } from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import { getSpotlightUrl } from '../../lib/collections/spotlights/helpers';
import { useStyles, defineStyles } from '../hooks/useStyles';
import { getSpotlightDisplayTitle } from '../spotlights/SpotlightItem';
import { SPOTLIGHT_DESCRIPTION_CLASSES } from '../spotlights/SpotlightDescriptionStyles';
import { useUltraFeedObserver } from './UltraFeedObserver';
import { AnalyticsContext } from '@/lib/analyticsEvents';
import FeedContentBody from "./FeedContentBody";
import CloudinaryImage2 from "../common/CloudinaryImage2";
import { getCloudinaryThumbnail } from '../common/cloudinaryHelpers';
import UltraFeedItemFooter from './UltraFeedItemFooter';
import ForumIcon from '../common/ForumIcon';
import LWTooltip from '../common/LWTooltip';
import { SHOW_ALL_BREAKPOINT_VALUE } from './ultraFeedSettingsTypes';
import { useCurrentTime } from '@/lib/utils/timeUtil';
import { FeedPostMetaInfo, FeedSpotlightMetaInfo } from './ultraFeedTypes';
import UsersNameWithModal from './UsersNameWithModal';
import { breakpoints } from '@/lib/breakpoints';

const footerBookmarkButtonClass = "UltraFeedItemFooter-bookmarkButton";

const buildVerticalFadeMask = (colorStops: string[]) => {
  return `linear-gradient(to bottom, ${colorStops.join(",")})`;
}

const generateVerticalFade = (theme: ThemeType, stops: Array<[number, number]>) => {
  const colorStops = stops.map(([opacity, position]) => 
    `${theme.palette.inverseGreyAlpha(opacity)} ${position * 100}%`
  );
  return buildVerticalFadeMask(colorStops);
}

const useUltraFeedSpotlightItemStyles = defineStyles(
  "UltraFeedSpotlightItem",
  (theme: ThemeType) => ({
    imageVerticalFade: {
      [breakpoints.down('sm')]: {
        mask: generateVerticalFade(theme, [
          [0, 0],
          [0.1, 0.05],
          [0.5, 0.10],
          [0.9, 0.15],
          [1, 0.20],
          [1, 0.80],
          [0.9, 0.85],
          [0.5, 0.90],
          [0.1, 0.95],
          [0, 1],
        ]),
      },
    },
    footer: {
      marginTop: 8,
      marginBottom: 12,
      position: 'relative',
      zIndex: 1,
      [`& .${footerBookmarkButtonClass}`]: {
        filter: `
            drop-shadow(0px 0px 2px ${theme.palette.background.default})
            drop-shadow(0px 0px 4px ${theme.palette.background.default})
            drop-shadow(0px 0px 8px ${theme.palette.background.default})
            drop-shadow(0px 0px 12px ${theme.palette.background.default})
            drop-shadow(0px 0px 20px ${theme.palette.background.default})
            drop-shadow(0px 0px 30px ${theme.palette.background.default})
          `,
        opacity: 1,
        color: `${theme.palette.grey[600]} !important`,
      },
      '& .SeeLessButton-root svg': {
        filter: `
            drop-shadow(0px 0px 4px ${theme.palette.background.default})
            drop-shadow(0px 0px 8px ${theme.palette.background.default})
            drop-shadow(0px 0px 16px ${theme.palette.background.default})
            drop-shadow(0px 0px 24px ${theme.palette.background.default})
            drop-shadow(0px 0px 40px ${theme.palette.background.default})
            drop-shadow(0px 0px 60px ${theme.palette.background.default})
          `,
        opacity: 1,
        color: `${theme.palette.grey[1000]} !important`,
      },
      [breakpoints.down('sm')]: {
        marginTop: 12,
        marginBottom: 0,
        marginLeft: -16,
        marginRight: -16,
        paddingLeft: 16,
        paddingRight: 16,
        paddingBottom: 12,
        order: 5,
        [`& .${footerBookmarkButtonClass}`]: {
          filter: 'none',
        },
        '& .SeeLessButton-root svg': {
          filter: 'none',
          color: `${theme.palette.ultraFeed.dim} !important`,
          opacity: 0.7,
        },
      },
    },
  }),
  { stylePriority: -1 }
);

const IMAGE_CLASSES = "absolute top-0 right-0 h-full object-cover max-md:relative max-md:top-auto max-md:right-auto max-md:h-auto max-md:max-h-[200px] max-md:min-h-[150px] max-md:w-full max-md:max-w-full max-md:object-center";
const IMAGE_FADE_CLASSES = "md:mask-[linear-gradient(to_right,transparent_0,var(--lw-color-always-white)_80%,var(--lw-color-always-white)_100%)]";

const SpotlightContentWrapper = ({ isPost, url, children }: {
  isPost: boolean;
  url: string;
  children: React.ReactNode;
}) => {
  return (
    <Link to={url} className="cursor-pointer">
      {children}
    </Link>
  );
};

const SpotlightTitle = ({ spotlight, url, className }: {
  spotlight: SpotlightDisplay;
  url: string;
  className?: string;
}) => {
  return (
    <div className={className}>
      <div className="flex items-baseline">
        <Link to={url} className="cursor-pointer text-[1.3rem] leading-[1.15] font-semibold text-balance whitespace-normal opacity-80 hover:no-underline hover:opacity-90">
          {getSpotlightDisplayTitle(spotlight)}
        </Link>
      </div>
    </div>
  );
};

const SpotlightMetaRow = ({ spotlight, spotlightDocument, post, showSubtitle, className }: {
  spotlight: SpotlightDisplay;
  spotlightDocument: { user?: UsersMinimumInfo | null } | null;
  post?: UltraFeedPost;
  showSubtitle: boolean;
  className?: string;
}) => {
  const subtitleComponent = spotlight.subtitleUrl ? <Link to={spotlight.subtitleUrl}>{spotlight.customSubtitle}</Link> : spotlight.customSubtitle;
    
  if (!spotlight.showAuthor && !spotlight.customSubtitle && !post?.contentsExcerpt?.wordCount) {
    return null;
  }
  
  return (
    <div className={className}>
      {spotlight.showAuthor && spotlightDocument?.user && (
        <UsersNameWithModal user={spotlightDocument.user} />
      )}
      
      {post?.contentsExcerpt?.wordCount && (
        <span>{post.contentsExcerpt.wordCount} words</span>
      )}
      
      {spotlight.customSubtitle && showSubtitle && (
        <span className="flex flex-nowrap items-baseline gap-2">
          <span className="type-post [font-family:inherit] [font-size:inherit] text-inherit italic">
            {subtitleComponent}
          </span>
          <LWTooltip title="This is a featured item">
            <ForumIcon icon="Star" className="relative top-0.5 text-ultra-feed-dim opacity-80 [--icon-size:16px]" />
          </LWTooltip>
        </span>
      )}
    </div>
  );
};

const SpotlightImage = ({ spotlight, spotlightDocument, className }: {
  spotlight: SpotlightDisplay;
  spotlightDocument: { user?: UsersMinimumInfo | null } | null;
  className?: string;
}) => {
  const classes = useStyles(useUltraFeedSpotlightItemStyles);
  
  if (!spotlight.spotlightSplashImageUrl && !spotlight.spotlightImageId) {
    return null;
  }
  
  return (
    <div className={classNames(className, spotlight.showAuthor && spotlightDocument?.user && "max-md:-mt-3")}>
      {spotlight.spotlightSplashImageUrl && 
        <img 
          loading="lazy"
          src={getCloudinaryThumbnail(spotlight.spotlightSplashImageUrl, 800)} 
          className={classNames(
            IMAGE_CLASSES,
            classes.imageVerticalFade,
            IMAGE_FADE_CLASSES,
            "transform-[translateX(13%)_scale(1.15)] brightness-120 max-md:transform-none",
          )}
        />
      }
      {spotlight.spotlightImageId && 
        <CloudinaryImage2
          publicId={spotlight.spotlightImageId}
          darkPublicId={spotlight.spotlightDarkImageId}
          className={classNames(
            IMAGE_CLASSES,
            classes.imageVerticalFade,
            spotlight.imageFade && (spotlight.imageFadeColor ? "md:mask-[linear-gradient(to_right,transparent_0,transparent_30%,var(--lw-color-always-white)_90%,var(--lw-color-always-white)_100%)]" : IMAGE_FADE_CLASSES),
          )}
          imgProps={{w: "800"}}
          loading="lazy"
        />
      }
    </div>
  );
};

const UltraFeedSpotlightItem = ({
  spotlight,
  post,
  index,
  showSubtitle=true,
  className,
  spotlightMetaInfo,
}: {
  spotlight: SpotlightDisplay,
  post?: UltraFeedPost,
  index: number,
  showSubtitle?: boolean,
  className?: string,
  spotlightMetaInfo?: FeedSpotlightMetaInfo | null,
}) => {
  const classes = useStyles(useUltraFeedSpotlightItemStyles);
  const { observe } = useUltraFeedObserver();
  const elementRef = useRef<HTMLDivElement | null>(null);
  const [isReplying, setIsReplying] = useState(false);
  const currentTime = useCurrentTime();
  
  const postMetaInfo: FeedPostMetaInfo = useMemo(() => ({
    displayStatus: 'expanded' as const,
    sources: ['spotlights'] as const,
    highlight: true, // TODO: might not always be true?
    lastServed: currentTime,
    lastViewed: null,
    lastInteracted: null,
    rankingMetadata: spotlightMetaInfo?.rankingMetadata,
  }), [currentTime, spotlightMetaInfo?.rankingMetadata]);


  useEffect(() => {
    const currentElement = elementRef.current;
    if (currentElement && spotlight) {
      observe(currentElement, {
        documentId: spotlight._id,
        documentType: 'spotlight',
        feedCardIndex: index,
        servedEventId: spotlightMetaInfo?.servedEventId ?? '',
      });
    }
  }, [observe, spotlight, index, spotlightMetaInfo?.servedEventId]);

  if (!spotlight) {
    return null;
  }

  const url = getSpotlightUrl(spotlight);
  const spotlightDocument = spotlight.post ?? spotlight.sequence ?? spotlight.tag;
  const isPost = spotlight.documentType === 'Post' && !!post;

  const style: React.CSSProperties & { [key: `--${string}`]: string | null } = {
    "--spotlight-fade": spotlight.imageFadeColor,
  }

  const replyConfig = {
    isReplying,
    onReplyClick: () => setIsReplying(!isReplying),
    onReplySubmit: () => setIsReplying(false),
    onReplyCancel: () => setIsReplying(false),
  };

  return (
    <AnalyticsContext ultraFeedElementType="feedSpotlight" spotlightId={spotlight._id} feedCardIndex={index}>
      <div
        ref={elementRef}
        id={spotlight._id}
        style={style}
        className={classNames(
          "mx-auto mb-3 w-section max-w-section bg-panel-banner-ad-translucent-heavy shadow-default hover:shadow-more-focused max-md:mb-0 max-md:w-auto max-md:overflow-visible max-md:px-4 max-md:pt-3 max-md:shadow-none max-md:hover:shadow-none",
          isPost ? "max-md:pb-0" : "max-md:pb-4",
          className,
        )}
      >
        <div className={classNames(
          "relative overflow-hidden max-md:overflow-visible",
          !!spotlight.imageFadeColor && "bg-(--spotlight-fade)",
        )}>
          <div className="relative flex flex-col overflow-hidden bg-panel-default max-md:overflow-visible max-md:bg-transparent">
            <div className={classNames(
              "relative z-1 flex min-h-[100px] w-full flex-col px-4 pt-3 max-md:min-h-auto max-md:px-0 max-md:pt-0",
              isPost ? "max-md:pb-0" : "pb-3 max-md:pb-4",
            )}>
              <SpotlightTitle
                spotlight={spotlight}
                url={url}
                className="relative z-1 mb-1 flex max-w-[calc(100%_-_150px)] flex-col gap-0.5 max-md:order-1 max-md:mb-3 max-md:max-w-full max-md:gap-1"
              />
              
              <SpotlightImage
                spotlight={spotlight}
                spotlightDocument={spotlightDocument}
                className="absolute top-0 right-0 z-0 m-0 flex h-full w-full justify-end self-stretch max-md:relative max-md:top-auto max-md:right-auto max-md:order-2 max-md:-mx-4 max-md:-mt-3 max-md:-mb-5 max-md:h-auto max-md:w-auto"
              />
              
              <SpotlightMetaRow
                spotlight={spotlight}
                spotlightDocument={spotlightDocument}
                post={post}
                showSubtitle={showSubtitle}
                className="relative z-1 mb-3 flex items-baseline gap-x-4 gap-y-1 text-[15.08px] text-dim max-md:order-3 max-md:mt-6 max-md:mb-0 max-md:flex-wrap max-md:gap-x-2 max-md:gap-y-0 max-md:[&>a]:whitespace-nowrap max-md:[&>span]:whitespace-nowrap"
              />
              
              <div className="z-1 flex max-w-[calc(100%_-_150px)] flex-col gap-2 max-md:relative max-md:order-4 max-md:mt-3 max-md:max-w-full">
                <SpotlightContentWrapper isPost={isPost} url={url}>
                  <FeedContentBody
                    html={spotlight.description?.html ?? ''}
                    initialWordCount={SHOW_ALL_BREAKPOINT_VALUE}
                    maxWordCount={SHOW_ALL_BREAKPOINT_VALUE}
                    hideSuffix
                    className={classNames(
                      SPOTLIGHT_DESCRIPTION_CLASSES,
                      "relative opacity-90 max-md:text-[1.3rem]",
                    )}
                  />
                </SpotlightContentWrapper>
              </div>
              
              {isPost && post && <div className={classes.footer}>
                  <UltraFeedItemFooter
                    document={post}
                    collectionName="Posts"
                    metaInfo={postMetaInfo}
                    replyConfig={replyConfig}
                    hideReacts={true}
                  />
                </div>}
            </div>
          </div>
        </div>
      </div>
    </AnalyticsContext>
  )
}

export default UltraFeedSpotlightItem;
