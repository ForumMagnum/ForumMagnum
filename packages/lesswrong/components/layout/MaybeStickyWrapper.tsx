import React, { ReactNode } from 'react';
import { useHeaderVisible } from '@/components/hooks/useHeaderVisible';
import StickyBox from '@/lib/vendor/react-sticky-box';
import classNames from 'classnames';

const StickyWrapper = ({children}: {
  children: ReactNode,
}) => {
  const {headerVisible, headerAtTop} = useHeaderVisible();

  return <StickyBox offsetTop={0} offsetBottom={20}>
    <div className={classNames(
      "mb-5 transition-transform duration-200 ease-in-out",
      headerVisible && !headerAtTop ? "transform-[translateY(calc(var(--header-height)_+_20px))]" : "translate-y-5",
    )}>
      {children}
    </div>
  </StickyBox>
}

export const MaybeStickyWrapper = ({sticky, children}: {
  sticky: boolean,
  children: ReactNode,
}) => {
  return sticky
    ? <StickyWrapper>{children}</StickyWrapper>
    : <>{children}</>;
}


