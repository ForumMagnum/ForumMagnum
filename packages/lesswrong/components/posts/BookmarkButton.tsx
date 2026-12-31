import React from 'react';
import { registerComponent } from '../../lib/vulcan-lib/components';
import withErrorBoundary from '../common/withErrorBoundary';
import classNames from 'classnames';
import { isFriendlyUI } from '../../themes/forumTheme';
import type { Placement as PopperPlacementType } from "popper.js"
import { useBookmark } from '../hooks/useBookmark';
import LWTooltip from '../common/LWTooltip';
import ForumIcon from '../common/ForumIcon';
import { BookmarkableCollectionName } from '@/lib/collections/bookmarks/constants';

const BookmarkButton = ({documentId, collectionName, initial, withText, placement="right", overrideTooltipText, className}: {
  documentId: string,
  collectionName: BookmarkableCollectionName,
  initial?: boolean,
  withText?: boolean,
  placement?: PopperPlacementType,
  overrideTooltipText?: string,
  className?: string,
}) => {
  const {icon, labelText, hoverText, toggleBookmark} = useBookmark(documentId, collectionName, initial);
  const Component = withText ? "a" : "span";
  return (
    <LWTooltip title={overrideTooltipText ?? hoverText} placement={withText ? "bottom" : placement}>
      <Component onClick={toggleBookmark} className={classNames(
        withText ? "mr-5 inline-block text-grey-600 print:hidden [&_svg]:-mx-[3px] [&_svg]:text-[1.35em]" : "cursor-pointer text-grey-400",
        withText && (isFriendlyUI() ? "[&_svg]:-mr-px [&_svg]:translate-y-[5px]" : "[&_svg]:translate-y-1.5"),
      )}>
        <ForumIcon
          icon={icon}
          className={className}
        /> {withText && labelText}
      </Component>
    </LWTooltip>
  );
}

export default registerComponent('BookmarkButton', BookmarkButton, {
  hocs: [withErrorBoundary],
});


