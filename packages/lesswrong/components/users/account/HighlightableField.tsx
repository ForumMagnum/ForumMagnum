import React, { useState, useRef, useEffect } from 'react';
import classNames from 'classnames';
import { useLocation } from '@/lib/routeUtil';
import { HIGHLIGHT_DURATION } from '@/components/comments/CommentFrame';

export const HighlightableField = ({ name, children }: { name: string, children: React.ReactNode }) => {
  const [highlight, setHighlight] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { query } = useLocation();

  useEffect(() => {
    if (name && name === query?.highlightField) {
      scrollRef.current?.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
      setHighlight(true);
      setTimeout(() => {
        setHighlight(false);
      }, HIGHLIGHT_DURATION * 1000);
    }
  }, [name, query?.highlightField]);

  return <div className={classNames(highlight && "animate-[highlightField_3s_ease-in-out_0s]")} ref={scrollRef}>{children}</div>;
};
