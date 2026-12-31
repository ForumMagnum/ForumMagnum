import React, { useRef } from 'react';
import classNames from 'classnames';
import Transition from 'react-transition-group/Transition';

/** Keep content mounted during collapse, and release clipping once expanded. */
const AnimatedCollapse = ({ expanded, children }: {
  expanded: boolean,
  children: React.ReactNode,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);

  return <Transition
    nodeRef={rootRef}
    in={expanded}
    timeout={200}
    mountOnEnter
    unmountOnExit
    onEnter={() => { rootRef.current?.getBoundingClientRect(); }}
  >
    {state => <div
      ref={rootRef}
      className={classNames(
        "AnimatedCollapse-root grid transition-[grid-template-rows] duration-200 ease-in-out motion-reduce:transition-none",
        (state === 'entering' || state === 'entered') ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        // The grid is only needed for the collapse animation. When printing,
        // Firefox won't split a grid item across pages, leaving large gaps
        // where comments are moved to the next page whole.
        (state === 'entering' || state === 'entered') && "print:block",
      )}
      inert={!expanded}
    >
      <div className={classNames(
        "flow-root min-h-0",
        // Let single-line comments shrink below their intrinsic text width after clipping is released.
        "min-w-0",
        state === 'entered' ? "overflow-visible" : "overflow-hidden",
      )}>
        {children}
      </div>
    </div>}
  </Transition>;
};

export default AnimatedCollapse;
