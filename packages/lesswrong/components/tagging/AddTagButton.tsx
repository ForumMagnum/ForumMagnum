import React, { ReactNode, useRef, useState }  from 'react';
import { Paper }from '@/components/widgets/Paper';
import { useTracking } from "../../lib/analyticsEvents";
import type { Placement as PopperPlacementType } from "popper.js"
import LWPopper from "../common/LWPopper";
import LWClickAwayListener from "../common/LWClickAwayListener";
import LWTooltip from "../common/LWTooltip";
import dynamic from 'next/dynamic';

const AddTagOrWikiPage = dynamic(() => import("./AddTagOrWikiPage"), { ssr: false });

const AddTagButton = ({onTagSelected, menuPlacement="bottom-start", isVotingContext, tooltip="Add a tag", children}: {
  onTagSelected: (props: {tagId: string, tagName: string}) => void,
  menuPlacement?: PopperPlacementType,
  isVotingContext?: boolean,
  tooltip?: string,
  children?: ReactNode,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const anchorEl = useRef<HTMLAnchorElement|null>(null);
  const { captureEvent } = useTracking()

  // The menu is a sibling of the tooltip rather than a descendant of it,
  // because mouse events bubble through portals: if it were inside, hovering
  // the menu would count as hovering the button.
  return <>
    <LWTooltip title={tooltip} disabled={isOpen}>
      <a onClick={() => {
          setIsOpen(true);
          captureEvent("addTagClicked")
        }}
        className="inline-block text-center text-grey-600 print:hidden"
        ref={anchorEl}
      >
        {children
          ? children
          : <span className="pl-1">
            + {`Add Wikitag`}
          </span>
        }
      </a>
    </LWTooltip>
    <LWPopper
      open={isOpen}
      anchorEl={anchorEl.current}
      placement={menuPlacement}
      allowOverflow
    >
      <LWClickAwayListener
        onClickAway={() => setIsOpen(false)}
      >
        <Paper>
          <AddTagOrWikiPage
            onlyTags={true}
            onTagSelected={({tagId, tagName}: {tagId: string, tagName: string}) => {
              setIsOpen(false);
              onTagSelected({tagId, tagName});
            }}
            isVotingContext={isVotingContext}
          />
        </Paper>
      </LWClickAwayListener>
    </LWPopper>
  </>
}

export default AddTagButton;


