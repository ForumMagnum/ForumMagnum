import React, { useCallback, useRef, useState } from 'react';
import { AnalyticsContext, useTracking } from '@/lib/analyticsEvents';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import ForumIcon from '../common/ForumIcon';
import LWPopper from '../common/LWPopper';
import LWClickAwayListener from '../common/LWClickAwayListener';
import DropdownMenu from '../dropdowns/DropdownMenu';
import DropdownItem from '../dropdowns/DropdownItem';
import { Paper } from '../widgets/Paper';
import { useCurrentUser } from '../common/withUser';
import { useDialog } from '../common/withDialog';
import LoginPopup from '../users/LoginPopup';

export const CommentsSubmitDropdown = ({handleSubmit}: {
  handleSubmit: (meta: {draft: boolean}) => Promise<void>,
}) => {
  const { captureEvent } = useTracking();
  const currentUser = useCurrentUser();
  const { openDialog } = useDialog();

  const [menuOpen, innerSetMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null)

  const setMenuOpen = useCallback((open: boolean) => {
    captureEvent("menuToggled", { openAfter: open, pageElementContext: "CommentsSubmitDropdown" });
    innerSetMenuOpen(open);
  }, [captureEvent, innerSetMenuOpen])

  return (
    <AnalyticsContext pageElementContext="CommentsSubmitDropdown">
      <div ref={dropdownRef} className="flex">
        <div className="my-auto h-[calc(100%_-_12px)] flex-1 opacity-90" />
        <Button
          className="CommentsSubmitDropdown-button min-w-0 rounded-none px-0.5 py-1.5 text-lw-tertiary-main shadow-none hover:opacity-50"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <ForumIcon className="translate-y-px" icon="ThickChevronDown" />
        </Button>
      </div>
      <LWPopper
        open={menuOpen}
        anchorEl={dropdownRef.current}
        placement="bottom-end"
        className="mt-1.5"
      >
        <LWClickAwayListener onClickAway={() => setMenuOpen(false)}>
          <Paper>
            <DropdownMenu className="rounded-sm bg-grey-0 dark:bg-grey-100">
              <DropdownItem
                title={"Save As Draft"}
                menuItemClassName="px-2! py-1!"
                onClick={() => {
                  if (!currentUser) {
                    openDialog({
                      name: "LoginPopup",
                      contents: ({onClose}) => <LoginPopup onClose={onClose}/>
                    });
                    return;
                  }

                  void handleSubmit({ draft: true });
                  setMenuOpen(false);
                }}
              />
            </DropdownMenu>
          </Paper>
        </LWClickAwayListener>
      </LWPopper>
    </AnalyticsContext>
  );
}

export default CommentsSubmitDropdown;
