import React, { useRef, useState } from 'react';
import Collapse from "@/lib/vendor/@material-ui/core/src/Collapse";
import { InteractionWrapper } from '@/components/common/useClickableCell';
import { useLocation } from "@/lib/routeUtil";
import classNames from 'classnames';

const TRANSITION_DURATION = 200;
export const EXPAND_FOOTNOTES_EVENT = "expand-footnotes";

export const locationHashIsFootnote = (hash: string) =>
  hash.startsWith("#fn") && !hash.startsWith("#fnref");
export const locationHashIsFootnoteBackreference = (hash: string) =>
  hash.startsWith("#fnref");

export function CollapsedFootnotes({ previewCount=3, attributes, footnoteElements }: {
  previewCount?: number,
  attributes: Record<string, unknown>,
  footnoteElements: React.ReactNode[],
}) {
  const {hash} = useLocation();
  const [collapsed, setCollapsed] = useState(!locationHashIsFootnote(hash ?? ""));
  const [fullyExpanded, setFullyExpanded] = useState(!collapsed);
  const ref = useRef<HTMLOListElement>(null);

  const preview = footnoteElements.slice(0, previewCount);
  const rest = footnoteElements.slice(previewCount);

  return (
    <div {...attributes}>
      {preview}
      <Collapse
        in={!collapsed}
        onEntered={() => setFullyExpanded(true)}
        timeout={TRANSITION_DURATION}
        className={classNames(collapsed && "-mt-[1.5em]", fullyExpanded && "overflow-visible")}
      >
        {rest}
      </Collapse>
      <Collapse in={collapsed} className="mt-[1em]">
        <InteractionWrapper>
          <span
            className="cursor-pointer font-sans text-[14px] font-semibold text-primary-main hover:text-primary-dark"
            onClick={() => setCollapsed(false)}
          >
            Show all footnotes
          </span>
        </InteractionWrapper>
      </Collapse>
    </div>
  );
}
