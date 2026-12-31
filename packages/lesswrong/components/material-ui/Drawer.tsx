import React, { useEffect, useRef, useState } from 'react';
import classNames from 'classnames';
import { Backdrop } from '../widgets/Backdrop';
import ClickAwayListener from '@/lib/vendor/react-click-away-listener';
import { createPortal } from 'react-dom';
import { Paper } from '../widgets/Paper';

// The same as the duration-300 on the drawer
const closeAnimDurationMs = 300;

/**
 * A side drawer. Vaguely inspired by material-UI's Drawer component, but with
 * almost no code in common.
 */
export function Drawer({className, paperClassName, onClose, anchor="left", open, variant="temporary", children}: {
  className?: string
  paperClassName?: string
  onClose: (event: any) => void
  anchor?: 'left'|'right';
  open: boolean;
  variant?: 'persistent' | 'temporary';
  children?: React.ReactNode;
}) {
  const [mounted, setMounted] = useState(false);
  const [slidIn, setSlidIn] = useState(false);
  const paperRef = useRef<HTMLDivElement|null>(null);
  const clickAwayListenerActive = useRef(0);
  const unmountTimer = useRef<ReturnType<typeof setTimeout>|null>(null);
  const [prevSlidIn, setPrevSlidIn] = useState(slidIn);
  const [animating, setAnimating] = useState(false);

  if (slidIn !== prevSlidIn) {
    setPrevSlidIn(slidIn);
    setAnimating(true);
  }

  useEffect(() => {
    if (!animating) {
      return;
    }
    const animationEndTimer = setTimeout(() => setAnimating(false), closeAnimDurationMs);
    return () => clearTimeout(animationEndTimer);
  }, [animating, slidIn]);
  
  useEffect(() => {
    if (open) {
      if (mounted) {
        setTimeout(() => {
          setSlidIn(true);
        }, 0);
      } else {
        setMounted(true);
      }
      setTimeout(() => {
        clickAwayListenerActive.current++;
      }, 100);
      return () => {
        // eslint-disable-next-line react-hooks/exhaustive-deps
        clickAwayListenerActive.current--;
      }
    } else {
      setSlidIn(false);
      
      // Unmount after the animation finishes, to prevent a drop-shadow
      // from the drawer overhanging into the visible part of the screen
      if (unmountTimer.current) {
        clearTimeout(unmountTimer.current);
      }
      unmountTimer.current = setTimeout(() => {
        setMounted(false);
      }, closeAnimDurationMs)
    }
    
    return () => {
      if (unmountTimer.current) {
        clearTimeout(unmountTimer.current);
      }
    };
  }, [open, mounted]);

  const paperWidth = paperRef.current?.clientWidth ?? 280;

  const drawer = (
    <Paper
      elevation={variant === 'temporary' ? 16 : 0}
      square
      nodeRef={paperRef}
      className={classNames(
        "absolute flex h-full flex-[1_0_auto] flex-col overflow-y-auto transition-transform duration-300 ease-out outline-none",
        paperClassName,
        anchor==="left" ? "right-full" : "left-full",
        animating && "pointer-events-none",
      )}
      style={slidIn ? {
        transform: `translateX(${anchor==="left" ? paperWidth : -paperWidth}px)`
      } : {}}
    >
      {children}
    </Paper>
  );

  const containerClassName = classNames(
    "fixed inset-y-0 z-drawer h-full w-0",
    anchor==="left" ? "left-0" : "right-0",
    className,
  );

  if (variant === 'persistent') {
    return (
      <div className={classNames("flex-none", containerClassName)}>
        {drawer}
      </div>
    );
  }
  
  // variant === temporary
  return <>
    {mounted && <Backdrop visible={slidIn}/>}
    {mounted && createPortal(
      <div className={containerClassName}>
        <ClickAwayListener onClickAway={(ev) => {
          if (clickAwayListenerActive.current > 0) {
            onClose?.(ev)
          }
        }}>
          <span>{drawer}</span>
        </ClickAwayListener>
      </div>,
      document.body
    )}
  </>;
}
