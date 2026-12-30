import React, { useRef, useEffect, RefObject } from "react";
import { recalculateTruncation, TRUNCATION_CLASSES } from "../../lib/truncateUtils";
import classNames from "classnames";
import FooterTag from "./FooterTag";

const reformatTagPlaceholder = (
  moreCount: number,
  _totalItems: number,
  moreNode: Element,
) => {
  moreNode.innerHTML = moreNode.innerHTML.replace(
    /\d+ more/,
    `${moreCount} more`,
  );
}

const TruncatedTagsList = ({post, expandContainer, className}: {
  post: PostsList | SunshinePostsList | PostsBestOfList,
  expandContainer: RefObject<HTMLDivElement|null>,
  className?: string,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const tags = post.tags;

  useEffect(() => {
    if (!tags?.length) {
      return;
    }
    const handler = () => recalculateTruncation(
      ref,
      expandContainer,
      reformatTagPlaceholder,
    );
    handler();
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, [tags, ref, expandContainer]);

  if (!tags?.length) {
    return null;
  }
  return (
    <div className={classNames("relative max-w-full overflow-hidden text-[13px] font-[450] whitespace-nowrap", className)} ref={ref}>
      <span className={classNames(TRUNCATION_CLASSES.item, TRUNCATION_CLASSES.placeholder)} />
      <div className={classNames(TRUNCATION_CLASSES.scratch, "pointer-events-none absolute opacity-0")} aria-hidden="true">
        {tags.map((tag) => tag &&
          <span key={tag._id} className={TRUNCATION_CLASSES.item}>
            <FooterTag tag={tag} smallText hoverable={false} />
          </span>
        )}
        <span className={classNames(TRUNCATION_CLASSES.more, "pl-1 text-grey-600")}>
          0 more
        </span>
      </div>
    </div>
  );
}

export default TruncatedTagsList;
