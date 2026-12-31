import React from 'react';
import { defaultFilter, getNamesAttachedReactionsByName} from '../../lib/voting/reactions';
import classNames from 'classnames';

const ReactionIcon = ({react, inverted=false, size=18}: {
  react: string,
  inverted?: boolean,
  size?: number,
}) => {
  const reactionType = getNamesAttachedReactionsByName(react);
  const opacity = reactionType.filter?.opacity ?? defaultFilter.opacity;
  const saturation = reactionType.filter?.saturate ?? defaultFilter.saturate;
  const padding = reactionType.filter?.padding ? `${reactionType.filter.padding}px` : undefined;

  const scale = reactionType.filter?.scale ?? defaultFilter.scale;
  const translateX = reactionType.filter?.translateX ?? defaultFilter.translateX
  const translateY = reactionType.filter?.translateY ?? defaultFilter.translateY

  const filterVars = {
    "--reaction-opacity": opacity,
    "--reaction-saturate": saturation,
  } as React.CSSProperties;

  return <span>
    <img
      src={reactionType.svg}
      style={{
        ...filterVars,
        transform: `scale(${scale}) translate(${translateX}px, ${translateY}px)`,
        padding,
        width:size, height:size,
      }}
      className={classNames(
        "mt-px align-middle",
        // The filter is on the img only; a filtered wrapper span misplaces icons in iOS Safari
        inverted ? "filter-[opacity(var(--reaction-opacity))_saturate(var(--reaction-saturate))_invert(1)] dark:filter-[opacity(var(--reaction-opacity))_saturate(var(--reaction-saturate))]" : "filter-[opacity(var(--reaction-opacity))_saturate(var(--reaction-saturate))] dark:filter-[opacity(var(--reaction-opacity))_saturate(var(--reaction-saturate))_invert(1)]",
      )}
    />
  </span>
}


export default ReactionIcon;


