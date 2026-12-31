import React from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import { postGetPageUrl } from '../../lib/collections/posts/helpers';
import classNames from 'classnames';
import MetaInfo from "../common/MetaInfo";
import KarmaDisplay from "../common/KarmaDisplay";

const SmallPostRow = ({post, hideKarma, wrap, widerSpacing, children}: {
  post: SmallPostLink,
  hideKarma?: boolean,
  wrap?: boolean,
  widerSpacing?: boolean,
  children?: React.ReactNode,
}) => {
  return <div className={classNames("flex type-body2 type-post text-[1.1rem] text-grey-900", widerSpacing && "mb-1")}>
    <div className="my-0.5 flex w-full justify-between">
      {!hideKarma &&
        <MetaInfo className="mr-3 ml-1 w-5 shrink-0 text-center">
          <KarmaDisplay document={post} placement="right" />
        </MetaInfo>
      }
      <Link
        to={postGetPageUrl(post)}
        className={classNames(
          "relative top-0.5 grow truncate text-lw-tertiary-dark",
          wrap && "mb-1 leading-[1.1em] [white-space:unset]",
        )}
      >
        {post.title}
      </Link>
      {children}
    </div>
  </div>
}

export default SmallPostRow;
