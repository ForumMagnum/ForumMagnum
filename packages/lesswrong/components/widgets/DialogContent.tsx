import React from 'react';
import { useForumType } from '@/components/hooks/useForumType';
import classNames from 'classnames';

export function DialogContent(props: {
  className?: string,
  children: React.ReactNode,
}) {
  const { isAF } = useForumType();
  const { children, className } = props;

  return (
    <div className={classNames(
      "flex-auto overflow-y-auto px-6 pt-0 pb-6 first:pt-6",
      isAF ? "[font-size:inherit] [line-height:inherit]" : "text-[15.08px] leading-[1.5em]",
      className,
    )}>
      {children}
    </div>
  );
}

