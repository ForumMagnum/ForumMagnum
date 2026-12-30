import React, { useRef, useEffect, RefObject, useCallback } from "react";
import { usePostsUserAndCoauthors } from "./usePostsUserAndCoauthors";
import { recalculateTruncation, TRUNCATION_CLASSES } from "../../lib/truncateUtils";
import classNames from "classnames";
import UsersNameDisplay from "../users/UsersNameDisplay";
import UsersNameWithModal from "../ultraFeed/UsersNameWithModal";
import UserNameDeleted from "../users/UserNameDeleted";
import LWTooltip from "../common/LWTooltip";

const reformatAuthorPlaceholder = (
  moreCount: number,
  totalItems: number,
  moreNode: Element,
  useMoreSuffix: boolean,
) => {


  let text: string;
  if (moreCount === totalItems) {
    text = `${moreCount} authors`;
  } else {
    if (useMoreSuffix) {
      text = `+ ${moreCount} more`;
    } else {
      text = `+${moreCount}`;
    }
  }
  moreNode.innerHTML = moreNode.innerHTML.replace(
    /(\+ \d+(?: more)?)|(\d+ authors)/,
    text,
  );
}

const TruncatedAuthorsList = ({post, expandContainer, className, useMoreSuffix = true, useUltraFeedModal = false, showSubscribedIcon = false}: {
  post: PostsList | SunshinePostsList | PostsBestOfList,
  expandContainer: RefObject<HTMLDivElement|null>,
  className?: string,
  useMoreSuffix?: boolean,
  useUltraFeedModal?: boolean,
  showSubscribedIcon?: boolean,
}) => {
  const {isAnon, authors, topCommentAuthor} = usePostsUserAndCoauthors(post);
  const UserNameComponent = useUltraFeedModal ? UsersNameWithModal : UsersNameDisplay;
  const ref = useRef<HTMLDivElement>(null);

  const reformatAuthorPlaceholderCurried = useCallback(
    (moreCount: number, totalItems: number, moreNode: Element) => reformatAuthorPlaceholder(moreCount, totalItems, moreNode, useMoreSuffix),
    [useMoreSuffix],
  );

  useEffect(() => {
    if (isAnon || authors.length === 0) {
      return;
    }

    const handler = () => recalculateTruncation(
      ref,
      expandContainer,
      reformatAuthorPlaceholderCurried,
    );
    handler();
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, [isAnon, authors, topCommentAuthor, ref, expandContainer, useMoreSuffix, reformatAuthorPlaceholderCurried]);
  return isAnon || authors.length === 0
    ? <UserNameDeleted />
    : (
      <div className={classNames("relative max-w-full overflow-hidden whitespace-nowrap", className)} ref={ref}>
        <span className={classNames(TRUNCATION_CLASSES.item, TRUNCATION_CLASSES.placeholder)}>
          <UserNameComponent user={authors[0]} {...(useUltraFeedModal && { tooltipPlacement: "bottom-start", showSubscribedIcon })} />
        </span>
        <div className={classNames(TRUNCATION_CLASSES.scratch, "pointer-events-none absolute opacity-0")} aria-hidden="true">
          {authors.map((author, i) =>
            <span key={author._id} className={TRUNCATION_CLASSES.item}>
              {i > 0 ? ", " : ""}
              <UserNameComponent user={author} {...(useUltraFeedModal && { tooltipPlacement: "bottom-start", showSubscribedIcon })} />
            </span>
          )}
          {authors.length > 1 && (
            <LWTooltip
              title={
                <div className="flex flex-col">
                  {authors.slice(1).map((author: UsersMinimumInfo) => (
                    <UserNameComponent 
                      key={author._id} 
                      user={author} 
                      {...(useUltraFeedModal && { simple: true, showSubscribedIcon })}
                    />
                  ))}
                </div>
              }
              className={classNames(TRUNCATION_CLASSES.more, "pl-1")}
            >
              + 0 more
            </LWTooltip>
          )}
        </div>
      </div>
    );
}

export default TruncatedAuthorsList;
