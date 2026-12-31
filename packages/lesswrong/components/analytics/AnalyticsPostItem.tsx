import React from "react";
import { postGetPageUrl } from "../../lib/collections/posts/helpers";
import { Link } from "../../lib/reactRouterWrapper";
import moment from "moment";
import type { PostAnalytics2Result } from "../hooks/useAnalytics";
import classNames from "classnames";

const VALUE_CELL_CLASSES = "text-center text-[14px] font-semibold";

export const AnalyticsPostItem = ({post, className}: {
  post: PostAnalytics2Result,
  className?: string,
}) => {
  const timeFromNow = moment(new Date(post.postedAt)).fromNow();
  const ago = timeFromNow !== "now"
    ? <span className="max-sm:hidden">&nbsp;ago</span>
    : null;

  const postAnalyticsLink = `/postAnalytics?postId=${post._id}`;

  return (
    <div className={classNames(
      "grid grid-cols-[60%_10%_10%_10%_10%] items-center border border-grey-200 py-3 pr-1 pl-3 max-md:grid-cols-[50%_12.5%_12.5%_12.5%_12.5%] max-sm:grid-cols-[45%_13.75%_13.75%_13.75%_13.75%]",
      className,
    )}>
      <div className="flex flex-col justify-between">
        <div className="truncate pr-3 text-[14px] leading-[22px] font-semibold">
          <Link to={postGetPageUrl(post)}>{post.title}</Link>
        </div>
        <div className="text-[13px] font-medium text-grey-700">
          {timeFromNow}
          {ago}
          {" · "}
          <Link to={postAnalyticsLink}>View detailed stats</Link>
        </div>
      </div>
      <div className={VALUE_CELL_CLASSES}>{post.views.toLocaleString()}</div>
      <div className={VALUE_CELL_CLASSES}>{post.reads.toLocaleString()}</div>
      <div className={VALUE_CELL_CLASSES}>{post.karma.toLocaleString()}</div>
      <div className={VALUE_CELL_CLASSES}>{post.comments.toLocaleString()}</div>
    </div>
  );
}

export default AnalyticsPostItem;
