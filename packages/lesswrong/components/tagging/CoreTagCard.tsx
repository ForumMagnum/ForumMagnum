import { useForumType } from '@/components/hooks/useForumType';
import React from 'react';
import classNames from 'classnames';
import { Link } from '../../lib/reactRouterWrapper';
import { tagGetUrl } from '../../lib/collections/tags/helpers';
import { siteImageSetting } from '@/lib/instanceSettings';
import CloudinaryImage2 from "../common/CloudinaryImage2";
import SubscribeButton from "./SubscribeButton";

const CoreTagCard = ({tag}: {
  tag: TagDetailsFragment
}) => {
  const { forumType } = useForumType();
  const imageId = tag.squareImageId || tag.bannerImageId

  return (
    <div className="flex w-full rounded-[6px] bg-page-active-area-background p-4">
      <div className="mr-4 h-[85px]">
        {imageId ? (
          <CloudinaryImage2 publicId={imageId} height={85} width={85} className="rounded-[5px] object-cover object-center" />
        ) : (
          <img src={siteImageSetting.get(forumType)} className="size-[85px] rounded-[5px] object-cover object-center" />
        )}
      </div>
      <div className={classNames(
        "flex flex-col",
        // required for text-overflow to work
        "min-w-0",
      )}>
        <Link to={tagGetUrl(tag)} className="overflow-hidden type-headline text-[16px] leading-5 font-bold whitespace-nowrap">
          {tag.shortName || tag.name}
        </Link>
        <div className="mt-1 type-comment text-[13px] leading-4 text-grey-650">{tag.postCount} posts</div>
        <div className="mt-auto">
          <SubscribeButton
            subscribeMessage={"Subscribe"}
            unsubscribeMessage={"Subscribed"}
            tag={tag}
          />
        </div>
      </div>
    </div>
  );
}

export default CoreTagCard;


