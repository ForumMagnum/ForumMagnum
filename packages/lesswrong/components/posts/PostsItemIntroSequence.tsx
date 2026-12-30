import { registerComponent } from '../../lib/vulcan-lib/components';
import React from 'react';
import { postGetPageUrl } from "../../lib/collections/posts/helpers";
import withErrorBoundary from '../common/withErrorBoundary';
import classNames from 'classnames';
import { useRecordPostView } from '../hooks/useRecordPostView';
import { AnalyticsContext } from "../../lib/analyticsEvents";
import { cloudinaryCloudName } from '@/lib/instanceSettings';
import KarmaDisplay from "../common/KarmaDisplay";
import PostsTitle, { undimReadTitleOnHoverClass } from "./PostsTitle";
import PostsUserAndCoauthors from "./PostsUserAndCoauthors";
import PostsItem2MetaInfo from "./PostsItem2MetaInfo";
import PostsItemTooltipWrapper from "./PostsItemTooltipWrapper";
import AnalyticsTracker from "../common/AnalyticsTracker";

const IMAGE_WIDTH = 292;
const IMAGE_HEIGHT = 96;

const PostsItemIntroSequence = ({
  post,
  sequence,
  showBottomBorder=true,
  hideAuthor=false,
  curatedIconLeft=false,
  translucentBackground=false,
  withImage,
}: {
  post: PostsList,
  chapter?: any,
  sequence?: SequencesPageFragment,
  showBottomBorder?: boolean,
  showPostedAt?: boolean,
  defaultToShowUnreadComments?: boolean,
  dense?: boolean,
  hideAuthor?: boolean,
  curatedIconLeft?: boolean,
  translucentBackground?: boolean,
  withImage?: boolean,
}) => {
  const { isRead } = useRecordPostView(post);
  const postLink = postGetPageUrl(post, sequence?._id);

  return (
    <AnalyticsContext pageElementContext="postItem" postId={post._id}>
      <div className={classNames(
        "relative w-full",
        translucentBackground ? "bg-panel-translucent backdrop-blur-[1px]" : "bg-panel-default",
        showBottomBorder && "border-b-2 border-grey-alpha/5 dark:border-b dark:border-grey-alpha/20",
      )}
      >
        <PostsItemTooltipWrapper
          post={post}
          className={classNames(
            "relative grid! grid-cols-[min-content_1fr_min-content] flex-nowrap items-center p-2.5 max-sm:flex-wrap max-sm:[grid-template-areas:'karma_title'_'karma_author']",
            undimReadTitleOnHoverClass,
            withImage ? "py-[15px] [grid-template-areas:'karma_title'_'karma_author']" : "[grid-template-areas:'karma_title_author'] max-sm:py-2",
          )}
        >
          <PostsItem2MetaInfo className="w-8 justify-center [grid-area:karma]">
            {<KarmaDisplay document={post} />}
          </PostsItem2MetaInfo>
          <span className="mr-3 min-h-[26px] shrink grow overflow-hidden text-ellipsis [grid-area:title] hover:opacity-100 max-sm:max-w-[80%] max-sm:pr-2 sm:relative sm:top-[3px]">
            <AnalyticsTracker
              eventType={"postItem"}
              captureOnMount={(eventData) => eventData.capturePostItemOnMount}
              captureOnClick={false}
            >
              <PostsTitle
                postLink={postLink}
                post={post}
                read={isRead}
                curatedIconLeft={curatedIconLeft}
              />
            </AnalyticsTracker>
          </span>
          {!post.isEvent && !hideAuthor && <PostsItem2MetaInfo className="z-post-item-author mr-3 w-min truncate [grid-area:author]">
            <PostsUserAndCoauthors post={post} abbreviateIfLong={true} />
          </PostsItem2MetaInfo>}

          <div className="grow sm:hidden"/>

          {withImage && sequence?.gridImageId && <div className={classNames(
            "absolute right-0 bottom-0 my-0 aspect-292/96 h-full overflow-hidden",
            // Overlay a white-to-transparent gradient over the image
            "after:absolute after:top-0 after:left-0 after:h-full after:w-full after:bg-[linear-gradient(to_right,var(--lw-background-color-panel-default)_0%,var(--lw-background-color-panel-translucent2)_30%,transparent_100%)]",
          )}>
            <img className="h-full w-auto opacity-60"
              src={`https://res.cloudinary.com/${cloudinaryCloudName}/image/upload/c_fill,dpr_2.0,g_custom,h_${IMAGE_HEIGHT},q_auto,w_${IMAGE_WIDTH}/v1/${
                sequence.gridImageId
              }`}
            />
          </div>}
        </PostsItemTooltipWrapper>

      </div>
    </AnalyticsContext>
  )
};

export default registerComponent('PostsItemIntroSequence', PostsItemIntroSequence, {
  hocs: [withErrorBoundary],
});

