import classNames from 'classnames';
import { postGetPageUrl } from '../../lib/collections/posts/helpers';
import IconButton from '@/lib/vendor/@material-ui/core/src/IconButton'
import NavigateBefore from '@/lib/vendor/@material-ui/icons/src/NavigateBefore'
import NavigateNext from '@/lib/vendor/@material-ui/icons/src/NavigateNext'
import React from 'react';
import { useUpdateContinueReading } from './useUpdateContinueReading';
import { Link } from '../../lib/reactRouterWrapper';
import { TooltipSpan } from '../common/FMTooltip';

const SequencesNavigationLink = ({ post, direction }: {
  post: PostSequenceNavigation['nextPost'] | PostSequenceNavigation['prevPost'] | null,
  direction: "left"|"right",
}) => {
  const updateContinueReading = useUpdateContinueReading(post?._id, post?.sequence?._id);
  
  const icon = (
    <IconButton classes={{root: classNames(
      "m-3 p-0",
      post ? "[&_svg]:text-grey-alpha/50!" : "[&_svg]:text-grey-alpha/20!",
    )}}>
      { (direction === "left") ? <NavigateBefore/> : <NavigateNext/> }
    </IconButton>
  );
  
  if (post) {
    const url = postGetPageUrl(post, post.sequence?._id);
    const button = (
      <Link onClick={() => updateContinueReading()} to={url}>
        {icon}
      </Link>
    )
    if (post.title) {
      return <TooltipSpan title={post.title} placement="top" hideOnTouchScreens>{button}</TooltipSpan>
    } else {
      return button;
    }
  } else {
    return icon;
  }
};

export default SequencesNavigationLink;
