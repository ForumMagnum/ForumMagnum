import React, { useState, useCallback } from 'react'
import HistoryIcon from '@/lib/vendor/@material-ui/icons/src/History';
import { Menu } from '@/components/widgets/Menu';
import moment from '../../../lib/moment-timezone';
import { TooltipSpan } from '@/components/common/FMTooltip';
import PostsRevisionsList from "./PostsRevisionsList";

const PostsRevisionSelector = ({ post, format }: {
  post: PostsBase,
  format: string,
}) => {
  const [anchorEl, setAnchorEl] = useState<HTMLElement|null>(null);
  
  const openMenu = useCallback((event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget)
  }, [setAnchorEl]);
  const closeMenu = useCallback(() => {
    setAnchorEl(null);
  }, [setAnchorEl]);
  const tooltip = anchorEl ? null : <span>
    This post has major past revisions. Click to view. <br/>
    <em>Originally published: {moment(new Date(post.postedAt)).format("LLL z")}</em>
  </span>
  return <React.Fragment>
    <TooltipSpan title={tooltip}>
      <span onClick={openMenu} className="cursor-pointer">
        <HistoryIcon className="relative top-[3px] mr-1 align-text-top [font-size:inherit]"/>
        <span>{ format ? 
          moment(new Date(post.postedAt)).format(format) :
          moment(new Date(post.postedAt)).fromNow()
        }</span>
      </span>
    </TooltipSpan>
    <Menu
      anchorEl={anchorEl}
      open={Boolean(anchorEl)}
      onClose={closeMenu}
    >
      <PostsRevisionsList post={post}/>
    </Menu>
  </React.Fragment>
}

export default PostsRevisionSelector;


