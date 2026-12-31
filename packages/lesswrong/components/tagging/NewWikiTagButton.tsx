import { useForumType } from '@/components/hooks/useForumType';
import React from 'react';
import { Paper }from '@/components/widgets/Paper';
import AddBoxIcon from '@/lib/vendor/@material-ui/icons/src/AddBox';
import { useCurrentUser } from '../common/withUser';
import { useDialog } from '@/components/common/withDialog';
import { getTagCreateUrl, tagUserHasSufficientKarma } from '../../lib/collections/tags/helpers';
import { useHover } from '../common/withHover';
import { AnalyticsContext } from '@/lib/analyticsEvents';
import LoginPopup from "../users/LoginPopup";
import SectionButton from "../common/SectionButton";
import LWPopper from "../common/LWPopper";
import DropdownItem from "../dropdowns/DropdownItem";
import SimpleDivider from "../widgets/SimpleDivider";

const ADD_TAG_BUTTON_CLASSES = "z-3 -mb-2.5 flex cursor-pointer items-center text-primary-dark max-[401px]:[&_span]:hidden [&_svg]:mr-1 [&_svg]:text-primary-dark!";

const NewWikiTagButton = ({ hideLabel=false, className }: {
  hideLabel?: boolean,
  className?: string
}) => {
  const { forumType } = useForumType();
  const { eventHandlers, hover, forceUnHover, anchorEl } = useHover();
  const currentUser = useCurrentUser();
  const { openDialog } = useDialog();

  const handleLogin = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    openDialog({
      name: "LoginPopup",
      contents: ({onClose}) => <LoginPopup onClose={onClose} />
    });
  };

  if (!currentUser) {
    return (
      <AnalyticsContext pageElementContext="newWikiTagButton">
        <div className={className}>
          <SectionButton onClick={handleLogin}>
            <div className={ADD_TAG_BUTTON_CLASSES}>
              <AddBoxIcon />
              {!hideLabel && <span>New Wikitag</span>}
            </div>
          </SectionButton>
        </div>
      </AnalyticsContext>
    );
  }

  if (!tagUserHasSufficientKarma(currentUser, "new", forumType)) {
    return null;
  }

  return (
    <AnalyticsContext pageElementContext="newWikiTagButton">
      <div {...eventHandlers} className={className}>
        <SectionButton>
          <div className={ADD_TAG_BUTTON_CLASSES} style={{ cursor: "pointer" }}>
            <AddBoxIcon />
            {!hideLabel && <span>New Wikitag</span>}
          </div>
          <LWPopper
            open={hover}
            anchorEl={anchorEl}
            placement="bottom-start"
            className="mt-2 ml-3"
          >
            <Paper>
              <div onClick={() => forceUnHover()}>
                <DropdownItem title="Wiki Only" to={`${getTagCreateUrl()}?type=wiki`} />
                <DropdownItem title="Wiki + Tag" to={getTagCreateUrl()} />
                <SimpleDivider />
                <DropdownItem
                  title={<span><em>What's the difference?</em></span>}
                  to="/w/what-s-a-wikitag"
                  onClick={() => forceUnHover()}
                />
              </div>
            </Paper>
          </LWPopper>
        </SectionButton>
      </div>
    </AnalyticsContext>
  );
};

export default NewWikiTagButton;


 
