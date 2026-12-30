import React, { ReactNode, useContext } from 'react';
import { curatedUrl } from '../recommendations/constants';
import { Link } from '../../lib/reactRouterWrapper';
import ForumIcon from "../common/ForumIcon";
import { PostIndicator, PostIndicatorHighlightContext, usePostIndicators } from './postIndicators';

const ICON_CLASSES = "relative top-[3px] text-grey-500 [--icon-size:15.6px]";

const IndicatorIcon = ({indicator, children}: {
  indicator: PostIndicator,
  children: ReactNode,
}) => {
  const { setHighlightedIndicator } = useContext(PostIndicatorHighlightContext);

  return <span
    className="mr-1"
    onMouseEnter={() => setHighlightedIndicator(indicator)}
    onMouseLeave={() => setHighlightedIndicator(null)}
  >
    {children}
  </span>
}

export const CuratedIcon = ({hasColor}: {
  hasColor?: boolean,
}) => {
  return <IndicatorIcon indicator="curated">
    <Link to={curatedUrl}>
      <ForumIcon icon="Star" className={ICON_CLASSES}/>
    </Link>
  </IndicatorIcon>
}

export const PostsItemIcons = ({post, hideCuratedIcon}: {
  post: PostsBase,
  hideCuratedIcon?: boolean,
}) => {
  const indicators = usePostIndicators(post);

  return <span className="mx-2 cursor-default leading-[1rem] empty:hidden">
    {indicators.curated && !hideCuratedIcon && <CuratedIcon/>}

    {indicators.recommended && <IndicatorIcon indicator="recommended">
      <ForumIcon icon="Sparkle" className={ICON_CLASSES} />
    </IndicatorIcon>}
  </span>
}
