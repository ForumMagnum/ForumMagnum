import React, { ReactNode, useState, useEffect, useRef, useCallback, useContext } from 'react';
import { useHover } from './withHover';
import classNames from 'classnames';
import { AnalyticsProps } from '../../lib/analyticsEvents';
import LWPopper from "./LWPopper";
import { getPopperTarget, isTraySlotPlacement, TooltipGroupContext, TooltipPlacement, TooltipSlotContent } from "./TooltipGroup";
import { defineStyles } from '../hooks/defineStyles';
import { useStyles } from '../hooks/useStyles';
import { useOpenHoverOnTap } from '../hooks/useOpenHoverOnTap';

const styles = defineStyles("LWTooltip", (_theme: ThemeType) => ({
  root: {
    // inline-block makes sure that the popper placement works properly (without flickering). "block" would also work, but there may be situations where we want to wrap an object in a tooltip that shouldn't be a block element.
    display: "inline-block",
  },
  tooltip: {
    maxWidth: 300,
    
    "& img": {
      maxWidth: "100%",
    },
  }
}), {stylePriority: -1});

export const TooltipSuggestedWidth = 270;

export type LWTooltipProps = {
  title?: ReactNode,
  placement?: TooltipPlacement,
  tooltip?: boolean,
  flip?: boolean,
  clickable?: boolean,
  inlineBlock?: boolean,
  As?: 'span' | 'div',
  disabled?: boolean,
  disabledOnMobile?: boolean,
  hideOnTouchScreens?: boolean,
  /** Make tapping the anchor on a touch screen open the tooltip, and tapping elsewhere close it. */
  openOnTap?: boolean,
  className?: string,
  /** Distance in px between the anchor and the tooltip, along the placement axis */
  distance?: number,
  analyticsProps?: AnalyticsProps,
  otherEventProps?: Record<string, Json | undefined>,
  titleClassName?: string
  popperClassName?: string,
  onShow?: () => void,
  onHide?: () => void,
  children?: ReactNode,
  forceOpen?: boolean,
  /**
   * By default, LWTooltip avoids rendering the underlying LWPopper element until the first time the anchor
   * element is hovered.  If this is set to true, the LWPopper will be rendered immediately.  This allows
   * displaying tooltips by the use of `forceOpen`, without requiring the user to hover over them.
   * e.g. to display a tooltip when a user has a command palette menu item selected with their keyboard.
   */
  renderWithoutHover?: boolean,
}

const LWTooltip = ({
  title,
  placement="bottom-start",
  tooltip=true,
  flip=true,
  clickable=false,
  inlineBlock=true,
  As="span",
  disabled=false,
  disabledOnMobile=false,
  hideOnTouchScreens=false,
  openOnTap=false,
  distance,
  analyticsProps,
  otherEventProps,
  titleClassName,
  popperClassName,
  onShow,
  onHide,
  children,
  className,
  forceOpen,
  renderWithoutHover,
}: LWTooltipProps) => {
  const classes = useStyles(styles);
  const group = useContext(TooltipGroupContext);
  const [delayedClickable, setDelayedClickable] = useState(false);

  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  // In the case where we have `renderWithoutHover: true`, we want the wrapping span/div
  // to serve as the default anchor element for the tooltip, since we won't have one
  // from `useHover` unless the user manually hovers over the element with their mouse.
  const defaultAnchorElRef = useRef<HTMLDivElement>(null);

  const clearDelayTimeout = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const { hover, everHovered, anchorEl, eventHandlers, forceUnHover } = useHover({
    eventProps: {
      pageElementContext: "tooltipHovered", // Can be overwritten by analyticsProps
      title: typeof title === "string" ? title : undefined,
      ...analyticsProps,
      ...otherEventProps,
    },
    disabledOnMobile,
    onEnter: onShow,
    onLeave: () => {
      onHide?.();
      clearDelayTimeout();
      setDelayedClickable(false);
    },
  });

  const hoverHandlers = useOpenHoverOnTap({ enabled: openOnTap, hover, eventHandlers, forceUnHover });

  // For the clickable case, we want to delay the opening of the tooltip by 200ms
  // so that users aren't interrupted when moving their mouse rapidly over
  // clickable elements
  useEffect(() => {
    if (hover && clickable) {
      clearDelayTimeout();
      timeoutRef.current = setTimeout(() => {
        setDelayedClickable(true);
        timeoutRef.current = null;
      }, 200);
    } else {
      clearDelayTimeout();
      setDelayedClickable(false);
    }
    
    return clearDelayTimeout;
  }, [hover, clickable, clearDelayTimeout]);

  if (!title) return <>{children}</>

  const isOpen = forceOpen || (hover && !disabled);
  const tooltipContent = <div className={classNames(
    tooltip && classes.tooltip,
    titleClassName
  )}>
    {title}
  </div>;
  const floatingTooltip = isTraySlotPlacement(placement)
    ? <TooltipSlotContent
        slot={placement.slot}
        open={isOpen}
        tooltip={tooltip}
        hideOnTouchScreens={hideOnTouchScreens}
        className={popperClassName}
      >
        {tooltipContent}
      </TooltipSlotContent>
    : <LWPopper
        {...getPopperTarget(placement, anchorEl ?? defaultAnchorElRef.current, group)}
        open={isOpen}
        tooltip={tooltip}
        allowOverflow={!flip}
        distance={distance}
        clickable={clickable && (delayedClickable || !!forceOpen)}
        hideOnTouchScreens={hideOnTouchScreens}
        className={popperClassName}
      >
        {tooltipContent}
      </LWPopper>;

  return <As className={classNames(
    inlineBlock && classes.root,
    className
  )} {...hoverHandlers} ref={defaultAnchorElRef}>
    { /* Only render the floating tooltip if this element has ever been hovered.
         (But keep it in the React tree thereafter, so it can remember its state
         and can have a closing animation if applicable. */ }
    {(everHovered || renderWithoutHover) && floatingTooltip}

    {children}
  </As>
}

export default LWTooltip;


