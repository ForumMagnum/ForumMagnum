import React from 'react';
import classNames from 'classnames';
import LWDialog from '../common/LWDialog';
import { DialogContent } from '../widgets/DialogContent';
import ForumIcon from '../common/ForumIcon';
import QuickTakesEntry from '../quickTakes/QuickTakesEntry';
import { useDisableBodyScroll } from '../hooks/useDisableBodyScroll';
import { useVisualViewportRect } from '../hooks/useVisualViewportRect';

type UltraFeedQuickTakeDialogProps = {
  onClose: () => void;
  currentUser: UsersCurrent | null;
}

const UltraFeedQuickTakeDialog = ({ onClose, currentUser }: UltraFeedQuickTakeDialogProps) => {
  const visualViewportRect = useVisualViewportRect();

  useDisableBodyScroll();

  const visibleAreaStyle = visualViewportRect
    ? { height: visualViewportRect.height, transform: `translateY(${visualViewportRect.offsetTop}px)` }
    : undefined;

  return (
    <LWDialog
      open={true}
      onClose={onClose}
      fullScreen
      maxWidth={false}
      disableBackdropClick
      backdrop="none"
      paperClassName="overflow-hidden!"
    >
      <div className="flex h-full flex-col" style={visibleAreaStyle}>
        <div className="relative z-1 flex h-16 shrink-0 items-center justify-start border-b border-grey-alpha/10 bg-[light-dark(rgba(255,255,255,.95),rgba(50,50,50,.98))] px-5 py-3 max-md:h-14 max-md:px-3 max-md:py-1">
          <ForumIcon
            icon="Close"
            onClick={onClose}
            className="cursor-pointer rounded-[4px] bg-grey-200 p-1.5 text-grey-600 [--icon-size:36px] hover:text-grey-700 [&_svg]:block"
          />
          <div className={classNames(
            "mx-auto my-0 text-[1.4rem] font-semibold",
            // to center title, account for close button width
            "pr-9",
          )}>New quick take</div>
        </div>
        <DialogContent className="overflow-y-auto p-0!">
          <QuickTakesEntry
            currentUser={currentUser}
            successCallback={onClose}
            className="rounded-none! p-4 [&_.form-component-EditorFormComponent]:mt-0 [&_.form-component-EditorFormComponent]:mb-3! [&_.form-component-EditorFormComponent]:rounded-[4px]! [&_.form-component-EditorFormComponent]:[--lexical-comment-min-height:150px]"
            cancelCallback={onClose}
            defaultExpanded={true}
            defaultFocus={true}
            submitButtonAtBottom={true}
          />
        </DialogContent>
      </div>
    </LWDialog>
  );
};

export default UltraFeedQuickTakeDialog;
