import { useForumType } from '@/components/hooks/useForumType';
import { AnnualReviewMarketInfo, highlightMarket } from '../../lib/collections/posts/annualReviewMarkets';
import React, { useMemo } from 'react';
import { useHover } from '../common/withHover';
import { Card } from "@/components/widgets/Paper";
import HoverOver from "../common/HoverOver";
import ContentStyles from "../common/ContentStyles";
import HoverPreviewLink from '@/components/linkPreview/HoverPreviewLink';
import { Link } from '@/lib/reactRouterWrapper';
import classNames from 'classnames';

const MARKET_OUTCOME_CLASSES = {
  expectedWinner: "rounded-[4px] border border-review-winner text-review-winner",
  expectedLoser: "text-slightly-intense2",
};

const PostsAnnualReviewMarketTag = ({annualReviewMarketInfo}: {
  annualReviewMarketInfo: AnnualReviewMarketInfo,
}) => {
  const { forumType } = useForumType();
  const { anchorEl, hover, eventHandlers } = useHover();

  const year = annualReviewMarketInfo.year
  const marketUrl = annualReviewMarketInfo.url
  const marketLongSlug = useMemo(() => {
    const [, userAndSlug] = marketUrl.match(/^https?:\/\/manifold\.markets\/(\w+\/[\w-]+)/) || [];
    return userAndSlug;
  }, [marketUrl]);

  const marketOutcomeClass = (highlightMarket(annualReviewMarketInfo, forumType)) ? "expectedWinner" : "expectedLoser"

  const decimalPlaces = 0;
  return <span>
    <div className={classNames(
      MARKET_OUTCOME_CLASSES[marketOutcomeClass],
      "box-border inline-block w-fit cursor-pointer px-1.5 py-[5px] font-normal type-content-numerals",
    )} {...eventHandlers}>
      {<HoverOver
          title={
            <Card className="w-[450px] px-4 pt-2 pb-4">
              <ContentStyles contentType="comment">
                <p>
                  <HoverPreviewLink href={marketUrl}>
                    Will this post make the top fifty of the {year+1} Annual Review?
                  </HoverPreviewLink>
                </p>
                <p>
                  The <Link to="/bestoflesswrong">LessWrong Review</Link> runs every year to select the posts that have most stood the test of time. This post is not yet eligible for review, but will be at the end of {year+1}. The top fifty or so posts are featured prominently on the site throughout the year.
                </p>
                <p>
                  Hopefully, the review is better than karma at judging enduring value. If we have accurate prediction markets on the review results, maybe we can have better incentives on LessWrong today.
                </p>
                <div data-manifold-id={marketLongSlug} className="manifold-preview">
                  <iframe
                    className="h-[405px] w-full border-none"
                    src={`https://manifold.markets/embed/${marketLongSlug}`}
                  />
                </div>
              </ContentStyles>
            </Card>
          }
          tooltip={false}
          clickable={true}
        >
        <a href={marketUrl} className="max-w-[400px]">
          {annualReviewMarketInfo.year} Top Fifty: {parseFloat((annualReviewMarketInfo.probability * 100).toFixed(decimalPlaces))}%
        </a>
      </HoverOver>
      }
    </div>
  </span>
};

export default PostsAnnualReviewMarketTag


