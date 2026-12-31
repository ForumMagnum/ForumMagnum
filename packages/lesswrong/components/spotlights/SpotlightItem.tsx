import Button from '@/lib/vendor/@material-ui/core/src/Button';
import EditIcon from '@/lib/vendor/@material-ui/icons/src/Edit';
import PublishIcon from '@/lib/vendor/@material-ui/icons/src/Publish';
import MoreVertIcon from '@/lib/vendor/@material-ui/icons/src/MoreVert';
import CloseIcon from '@/lib/vendor/@material-ui/icons/src/Close';
import classNames from 'classnames';
import React, { CSSProperties, useCallback, useState } from 'react';
import { userGetProfileUrlFromSlug } from '../../lib/collections/users/helpers';
import { Link } from '../../lib/reactRouterWrapper';
import { userCanDo } from '../../lib/vulcan-users/permissions';
import { useCurrentUser } from '../common/withUser';
import { getSpotlightUrl } from '../../lib/collections/spotlights/helpers';
import { usePublishAndDeDuplicateSpotlight } from './withPublishAndDeDuplicateSpotlight';
import { AnalyticsContext } from '@/lib/analyticsEvents';
import MetaInfo from "../common/MetaInfo";
import FormatDate from "../common/FormatDate";
import AnalyticsTracker from "../common/AnalyticsTracker";
import { ContentItemBody } from "../contents/ContentItemBody";
import CloudinaryImage2 from "../common/CloudinaryImage2";
import { getCloudinaryThumbnail } from '../common/cloudinaryHelpers';
import SpotlightEditorStyles from "./SpotlightEditorStyles";
import { SpotlightStartOrContinueReading } from "./SpotlightStartOrContinueReading";
import { Typography } from "../common/Typography";
import LWTooltip from "../common/LWTooltip";
import ForumIcon from "../common/ForumIcon";
import { useMutation } from "@apollo/client/react";
import { useQuery } from '@/lib/crud/useQuery';
import { gql } from "@/lib/generated/gql-codegen";
import { withDateFields } from '@/lib/utils/dateUtils';
import { defineStyles, useStyles } from '../hooks/useStyles';
import { SuspenseWrapper } from '../common/SuspenseWrapper';
import range from 'lodash/range';
import { CommentByIdSuspense } from '../comments/CommentById';
import { singleLineInitialStates } from '../comments/CommentPool/standardInitialStates';
import { SingleLineCommentPlaceholder } from '../comments/SingleLineComment';
import { spotlightDescriptionRules } from './SpotlightDescriptionStyles';
import { INKHAVEN_RESIDENCY_3_EARLY_BIRD_DESCRIPTION_HTML, INKHAVEN_RESIDENCY_3_EARLY_BIRD_LINE, INKHAVEN_RESIDENCY_3_SPOTLIGHT_ID } from '../seasonal/Inkhaven2026Banner';

import dynamic from 'next/dynamic';
import { getClassName } from '@/lib/jssStyles';
import type { CommentFrameStyles } from '@/components/comments/CommentFrame';
import type { ckEditorPluginStyles } from '@/components/editor/ckEditorStyles';
import ContentStyles from '../common/ContentStyles';
const SpotlightForm = dynamic(() => import('./SpotlightForm').then(mod => ({ default: mod.SpotlightForm })), { ssr: false });

const SpotlightDisplayUpdateMutation = gql(`
  mutation updateSpotlightSpotlightItem($selector: SelectorInput!, $data: UpdateSpotlightDataInput!) {
    updateSpotlight(selector: $selector, data: $data) {
      data {
        ...SpotlightDisplay
      }
    }
  }
`);

const SpotlightEditQueryFragmentQuery = gql(`
  query SpotlightItem($documentId: String) {
    spotlight(input: { selector: { documentId: $documentId } }) {
      result {
        ...SpotlightEditQueryFragment
      }
    }
  }
`);

const TEXT_WIDTH = 350;

const styles = defineStyles("SpotlightItem", (theme: ThemeType) => ({
  description: spotlightDescriptionRules(theme),
  editDescription: {
    '& .form-input': {
      margin: 0
    },
    '& .ck.ck-content.ck-editor__editable': spotlightDescriptionRules(theme),
    [`& .${getClassName<typeof ckEditorPluginStyles>("CKEditor", "ckWrapper")} .ck.ck-content`]: {
      marginLeft: 0,
    },
    '& .ck.ck-editor__editable_inline': {
      padding: 0,
      border: "none !important",
    },
    '& .form-submit button': {
      position: "absolute",
      bottom: -38,
      right: 0,
      marginLeft: 12
    }
  },
  review: {
    [`&& .${getClassName<CommentFrameStyles>("CommentFrame", "node")}`]: {
      border: "none",
      margin: 0,
    },
    '& .SingleLineComment-commentInfo': {
      paddingLeft: 13,
      backgroundColor: theme.palette.panelBackground.translucent3,
      borderRadius: 0
    },
    '& .CommentsItem-root': {
      borderBottom: theme.palette.border.extraFaint,
      backgroundColor: theme.palette.background.pageActiveAreaBackground,
      '&:last-child': {
        borderTop: theme.palette.border.extraFaint,
      }
    },
    '& .comments-node-root': {
      backgroundColor: 'unset',
    },
  }
}), {
  stylePriority: -1
});

const IMAGE_FADE_CLASSES = "mask-[linear-gradient(to_right,transparent_0,var(--lw-color-always-white)_80%,var(--lw-color-always-white)_100%)]";
const ADMIN_BUTTON_ICON_CLASSES = "z-spotlight-item-close-button w-[18px] cursor-pointer opacity-0 group-hover/spotlight-item:opacity-20 max-md:w-4 max-md:text-grey-0 max-md:opacity-20";

export function getSpotlightDisplayTitle(spotlight: SpotlightDisplay): string {
  const { customTitle, post, sequence, tag } = spotlight;
  if (customTitle) return customTitle;

  if (post) return post.title;
  if (sequence) return sequence.title;
  if (tag) return tag.name;

  // We should never reach this
  return "";
}

function getSpotlightDisplayReviews(spotlight: SpotlightDisplay) {
  if (spotlight.post) {
    return spotlight.post.reviews ?? [];
  }
  return [];
}

export const SpotlightItem = ({
  spotlight,
  showAdminInfo,
  hideBanner,
  showSubtitle=true,
  refetchAllSpotlights,
  isDraftProcessing,
  className,
  children,
  ref,
  inert,
}: {
  spotlight: SpotlightDisplay,
  showAdminInfo?: boolean,
  hideBanner?: () => void,
  showSubtitle?: boolean,
  // This is so that if a spotlight's position is updated (in SpotlightsPage), we refetch all of them to display them with their updated positions and in the correct order
  refetchAllSpotlights?: () => void,
  isDraftProcessing?: boolean,
  className?: string,
  children?: React.ReactNode,
  ref?: React.Ref<HTMLDivElement>,
  inert?: boolean,
}) => {
  const classes = useStyles(styles);
  const currentUser = useCurrentUser()

  const [edit, setEdit] = useState<boolean>(false)
  const [editDescription, setEditDescription] = useState<boolean>(false)

  const url = getSpotlightUrl(spotlight);

  const duration = spotlight.duration

  const onUpdate = useCallback(() => {
    setEdit(false);
    refetchAllSpotlights?.();
  }, [refetchAllSpotlights]);

  const { data } = useQuery(SpotlightEditQueryFragmentQuery, {
    variables: { documentId: spotlight._id },
    skip: !(edit || editDescription),
  });
  const editableSpotlight = data?.spotlight?.result;

  const [updateSpotlight] = useMutation(SpotlightDisplayUpdateMutation);

  const { publishAndDeDuplicateSpotlight } = usePublishAndDeDuplicateSpotlight();

  const toggleDraft = useCallback(async () => {
    if (!currentUser || !userCanDo(currentUser, 'spotlights.edit.all')) {
      return;
    }
    if (!spotlight.draft) {
      await updateSpotlight({
        variables: {
          selector: { _id: spotlight._id },
          data: { draft: !spotlight.draft }
        }
      });
    } else {
      await publishAndDeDuplicateSpotlight({spotlightId: spotlight._id})
    }
    refetchAllSpotlights?.();
  }, [currentUser, spotlight._id, spotlight.draft, updateSpotlight, publishAndDeDuplicateSpotlight, refetchAllSpotlights]);

  const handleUndraftSpotlight = async () => {
    if (isDraftProcessing && spotlight.draft) {
      await publishAndDeDuplicateSpotlight({spotlightId: spotlight._id})
      refetchAllSpotlights?.()
    }
  }

  const deleteDraft = useCallback(async () => {
    if (!currentUser || !userCanDo(currentUser, 'spotlights.edit.all')) {
      return;
    }
    await updateSpotlight({
      variables: {
        selector: { _id: spotlight._id },
        data: { deletedDraft: true }
      }
    });
    refetchAllSpotlights?.();
  }, [currentUser, spotlight._id, refetchAllSpotlights, updateSpotlight]);

  const promoteSpotlightNow = useCallback(async () => {
    if (!currentUser || !userCanDo(currentUser, 'spotlights.edit.all') || spotlight.draft) {
      return;
    }
    await updateSpotlight({
      variables: {
        selector: { _id: spotlight._id },
        data: { lastPromotedAt: new Date(), draft: false, deletedDraft: false }
      }
    });
    refetchAllSpotlights?.();
  }, [currentUser, spotlight._id, spotlight.draft, updateSpotlight, refetchAllSpotlights]);

  // Define fade color with a CSS variable to be accessed in the styles
  const style = {
    "--spotlight-fade": spotlight.imageFadeColor,
  } as CSSProperties;
  const isInkhavenEarlyBird = spotlight._id === INKHAVEN_RESIDENCY_3_SPOTLIGHT_ID;
  const displaySubtitle = isInkhavenEarlyBird ? INKHAVEN_RESIDENCY_3_EARLY_BIRD_LINE : spotlight.customSubtitle;
  const descriptionHtml = isInkhavenEarlyBird
    ? INKHAVEN_RESIDENCY_3_EARLY_BIRD_DESCRIPTION_HTML
    : (spotlight.description?.html ?? '');
  const subtitleComponent = spotlight.subtitleUrl ? <Link to={spotlight.subtitleUrl}>{displaySubtitle}</Link> : displaySubtitle

  const spotlightDocument = spotlight.post ?? spotlight.sequence ?? spotlight.tag;
  const spotlightReviews = getSpotlightDisplayReviews(spotlight);

  return <AnalyticsContext pageElementContext="spotlightItem">
      <AnalyticsTracker eventType="spotlightItem" captureOnMount captureOnClick={false}>
        <div
          id={spotlight._id}
          ref={ref}
          inert={inert}
          style={style}
          className={classNames(
            "SpotlightItem-root mx-auto mb-3 max-w-section shadow-default",
            // TODO: replace this hacky solution with a more comprehensive refactoring of SingleColumnSection.
            // (SingleColumnLayout should probably be replaced by grid-css in Layout.tsx)
            "md:w-section",
            className,
          )}
      >
        <div className={classNames(
          "group/spotlight-item relative hover:shadow-more-focused",
          !!spotlight.imageFadeColor && "bg-(--spotlight-fade)",
        )}>
          <div className="relative bg-panel-default">
            <div className={classNames(
              "relative z-spotlight-item mr-[150px] flex flex-col justify-between py-4 pr-[35px] pl-4 max-sm:mr-[50px] sm:min-h-[100px] max-md:[&_br]:hidden",
              // Drop shadow that helps the text stand out from the background image
              "text-shadow-[0px_0px_10px_var(--lw-background-color-default),0px_0px_20px_var(--lw-background-color-default)]",
              spotlight.documentType === "Post" && "pb-3",
            )}>
              <div className="flex items-center type-post text-[20px] leading-[1.2em] type-small-caps">
                <Link to={url}>
                  {getSpotlightDisplayTitle(spotlight)}
                </Link>
                <span className="ml-2">
                  {showAdminInfo && userCanDo(currentUser, 'spotlights.edit.all') && <LWTooltip title="Edit Spotlight">
                    <EditIcon className={ADMIN_BUTTON_ICON_CLASSES} onClick={() => setEditDescription(!editDescription)}/>
                  </LWTooltip>}
                </span>
              </div>
              {displaySubtitle && showSubtitle && <div className="-mt-px min-h-[25px] type-post text-[15px] text-grey-700 italic">
                {subtitleComponent}
              </div>}
              <ContentStyles contentType="post" className={classNames(
                classes.description,
                "relative mt-[7px] mb-2.5 max-sm:hidden",
              )}>
                {(editDescription && editableSpotlight) ? 
                  <div className={classes.editDescription}>
                    <SpotlightForm
                      initialData={withDateFields(editableSpotlight, ['lastPromotedAt'])}
                      descriptionOnly
                      onSuccess={() => { setEditDescription(false); void handleUndraftSpotlight() }}
                    />
                  </div>
                  :
                  <ContentItemBody
                    dangerouslySetInnerHTML={{__html: descriptionHtml}}
                    description={`${spotlight.documentType} ${spotlightDocument?._id}`}
                  />
                }
              </ContentStyles>
              {spotlight.showAuthor && spotlightDocument?.user && <Typography variant='body2' className="mt-1 text-grey-600">
                by <Link className="text-primary-main" to={userGetProfileUrlFromSlug(spotlightDocument?.user.slug)}>{spotlightDocument?.user.displayName}</Link>
              </Typography>}
              {spotlight.documentType === 'Sequence' && <SuspenseWrapper name="SpotlightStartOrContinueReading">
                <SpotlightStartOrContinueReading spotlight={spotlight}/>
              </SuspenseWrapper>}
            </div>
            {spotlight.spotlightSplashImageUrl && <div className="absolute top-0 right-0 h-full w-full overflow-hidden">
              <img src={getCloudinaryThumbnail(spotlight.spotlightSplashImageUrl, 800)} className={classNames(
                IMAGE_FADE_CLASSES,
                "absolute top-0 right-0 h-full",
                spotlight._id === INKHAVEN_RESIDENCY_3_SPOTLIGHT_ID
                  // Mobile cards drop the body, so the splash is otherwise a thin strip.
                  // Zoom into the typewriter (lower-right of this splash).
                  ? "max-sm:top-auto max-sm:-right-[6%] max-sm:bottom-[calc(-42%_+_8px)] max-sm:h-[240%] max-sm:w-auto"
                  // Splash images aren't quite designed for this context and need this adjustment.
                  // Scale 1.15 to deal with a few random images that had weird whitespace.
                  : "translate-x-[13%] scale-115 brightness-120",
              )}/>
            </div>}
            {spotlight.spotlightImageId && <CloudinaryImage2
              publicId={spotlight.spotlightImageId}
              darkPublicId={spotlight.spotlightDarkImageId}
              className={classNames(
                "absolute top-0 right-0 h-full",
                spotlight.imageFade && (spotlight.imageFadeColor ? "mask-[linear-gradient(to_right,transparent_0,transparent_30%,var(--lw-color-always-white)_90%,var(--lw-color-always-white)_100%)]" : IMAGE_FADE_CLASSES),
              )}
              imgProps={{w: "500"}}
              loading="lazy"
            />}
          </div>
          {spotlightReviews.length > 0 && <SpotlightReviews reviewIds={spotlightReviews.map(r=>r._id)}/>}
          {hideBanner && <div className="absolute top-0 right-0">
            <LWTooltip title="Hide this spotlight" placement="right">
              <Button
                // This button is on top of an image that doesn't invert in dark mode, so
                // we can't use palette-colors that invert
                className="z-spotlight-item-close-button min-h-[0.75em] min-w-[0.75em] p-[0.5em] text-grey-300 group-hover/spotlight-item:bg-[light-dark(var(--lw-background-color-panel-default),white)]! group-hover/spotlight-item:text-[light-dark(var(--lw-color-grey-400),rgba(0,0,0,.7))]"
                onClick={hideBanner}
              >
                <ForumIcon icon="Close" />
              </Button>
            </LWTooltip>
          </div>}
          <div className="absolute max-md:top-1 max-md:right-2 md:top-1.5 md:-right-7">
            {userCanDo(currentUser, 'spotlights.edit.all') && <LWTooltip title="Edit Spotlight">
              <MoreVertIcon className={ADMIN_BUTTON_ICON_CLASSES} onClick={() => setEdit(!edit)}/>
            </LWTooltip>}
          </div>
          <div className="absolute max-md:top-[33px] max-md:right-2 md:top-[35px] md:-right-7">
            {showAdminInfo && userCanDo(currentUser, 'spotlights.edit.all') && 
              <LWTooltip title={spotlight.draft ? "Undraft, and archive duplicates" : "Draft"}>
                <PublishIcon className={classNames(ADMIN_BUTTON_ICON_CLASSES, !spotlight.draft && "rotate-180")} onClick={() => toggleDraft()}/>
              </LWTooltip>
            }
          </div>
          {spotlight.draft && <div className="absolute bottom-0 max-md:right-2 md:-right-7">
            {showAdminInfo && userCanDo(currentUser, 'spotlights.edit.all') && <LWTooltip title="Archive">
              <CloseIcon className={ADMIN_BUTTON_ICON_CLASSES} onClick={() => deleteDraft()}/>
            </LWTooltip>}
          </div>}
        </div>
        {(edit && editableSpotlight) && <div className="border-t border-grey-alpha/10 bg-translucent-background px-4 py-2">
              <SpotlightEditorStyles>
              <SpotlightForm
                initialData={withDateFields(editableSpotlight, ['lastPromotedAt'])}
                onSuccess={onUpdate}
              />
              </SpotlightEditorStyles>
            </div>
        }
        {!edit && showAdminInfo &&  <div className="pt-1.5 pb-3 text-right">
              {spotlight.draft && <MetaInfo>[Draft]</MetaInfo>}
              <MetaInfo>{spotlight.position}</MetaInfo>
              <MetaInfo><FormatDate date={spotlight.lastPromotedAt} format="YYYY-MM-DD"/></MetaInfo>
              <LWTooltip title={`This will be on the frontpage for ${duration} days when it rotates in`}>
                <MetaInfo>{duration} days</MetaInfo>
              </LWTooltip>
              {!spotlight.draft && userCanDo(currentUser, 'spotlights.edit.all') &&
                <LWTooltip title="Show this spotlight immediately">
                  <Button size="small" className="ml-2 min-w-0 p-0 normal-case" onClick={() => void promoteSpotlightNow()}>
                    Make current
                  </Button>
                </LWTooltip>
              }
            </div>
        }
      </div>
    </AnalyticsTracker>
  </AnalyticsContext>
}

const SpotlightReviews = ({reviewIds}: {
  reviewIds: string[]
}) => {
  return <div className="w-full max-w-section border-t border-grey-alpha/8 bg-panel-default max-sm:hidden">
    <SuspenseWrapper name="SpotlightReviews" fallback={<SpotlightReviewsFallback numReviews={reviewIds.length}/>}>
      {reviewIds.map(reviewId => <SpotlightReviewComment key={reviewId} id={reviewId}/>)}
    </SuspenseWrapper>
  </div>
}

const SpotlightReviewsFallback = ({numReviews}: {
  numReviews: number
}) => {
  const classes = useStyles(styles);
  return <div className={classes.review}>
    {range(numReviews).map(i => <SingleLineCommentPlaceholder key={i} nestingLevel={1}/>)}
  </div>
}

const SpotlightReviewComment = ({id}: {
  id: string
}) => {
  const classes = useStyles(styles);
  return <div className={classes.review}>
    <CommentByIdSuspense
      commentId={id}
      treeOptions={{
        singleLineCollapse: true,
        hideSingleLineMeta: true,
      }}
      getInitialStates={singleLineInitialStates}
      nestingLevel={1}
      loadChildren={false}
    />
  </div>
}
