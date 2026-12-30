import classNames from 'classnames';
import React from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import { CoreReadingCollection } from './LWCoreReading';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import CloseIcon from '@/lib/vendor/@material-ui/icons/src/Close';
import moment from 'moment';
import { useCookiesWithConsent } from '../hooks/useCookiesWithConsent';
import { HIDE_COLLECTION_ITEM_PREFIX } from '../../lib/cookies/cookies';
import { TooltipSpan } from '../common/FMTooltip';
import { Typography } from "../common/Typography";
import LinkCard from "../common/LinkCard";
import ContentStyles, { useCommentBodyClassName } from "../common/ContentStyles";
import { ContentItemBody } from "../contents/ContentItemBody";
import PostsTooltip from "../posts/PostsPreviewTooltip/PostsTooltip";

export const CollectionsItem = ({showCloseIcon, collection}: {
  collection: CoreReadingCollection,
  showCloseIcon?: boolean,
}) => {
  const commentBodyClassName = useCommentBodyClassName();
  const { firstPost } = collection;

  const cookieName = `${HIDE_COLLECTION_ITEM_PREFIX}${collection.id}`; //hiding in one place, hides everywhere
  const [cookies, setCookie] = useCookiesWithConsent([cookieName]);

  if (cookies[cookieName]) {
    return null;
  }

  const hideBanner = () => setCookie(
    cookieName,
    "true", {
    expires: moment().add(30, 'days').toDate(), //TODO: Figure out actual correct hiding behavior
    path: "/"
  });

  const description = <ContentItemBody
    dangerouslySetInnerHTML={{__html: collection.summary}}
    description={`sequence ${collection.id}`}
  />

  return <div className={classNames(
    "group/collections-item mb-3",
    collection.small && "w-[calc(50%_-_8px)] max-md:w-full",
  )}>
    <LinkCard to={collection.url} className="flex w-full justify-between bg-panel-default shadow-default hover:shadow-more-focused">
      <div className="flex flex-col justify-between pt-4 pr-[35px] pb-3 pl-4">
        <Typography variant="title" className="font-header text-[20px] type-small-caps">
          <Link to={collection.url}>{collection.title}</Link>
        </Typography>
        {collection.subtitle && <div  className="inline-block type-body2 type-post opacity-60">
          {collection.subtitle}
        </div>}
        <ContentStyles contentType="postHighlight" className="mt-3.5 text-[15.08px] leading-[1.65rem] [&_p]:my-[0.5em]">
          {collection.hideSummaryOnMobile ? <div className="max-sm:hidden">
            {description}
          </div> : description}
        </ContentStyles>
        {firstPost && <div className={classNames("text-grey-500 [&_a]:text-primary-main", commentBodyClassName)}>
          First Post: <PostsTooltip inlineBlock postId={firstPost.postId}>
            <Link to={firstPost.postUrl}>{firstPost.postTitle}</Link>
          </PostsTooltip>
        </div>}
      </div>

      {collection.imageUrl && <img src={collection.imageUrl} className="object-cover max-sm:w-24" style={{width: collection.imageWidth || 130}}/>}

      {showCloseIcon && <TooltipSpan title="Hide this for the next month" className="absolute top-0 right-0">
        <Button onClick={hideBanner} className="min-h-[0.75em] min-w-[0.75em] p-[0.5em] text-grey-300 group-hover/collections-item:text-grey-100">
          <CloseIcon />
        </Button>
      </TooltipSpan>}
    </LinkCard>
  </div>
}

export default CollectionsItem


