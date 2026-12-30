import React, { useRef, useState, useEffect } from 'react';
import { useHover } from "../common/withHover";
import { useThemeColor } from '../themes/useTheme';
import type { ClickAwayEvent } from '../../lib/vendor/react-click-away-listener';
import CommentIcon from '@/lib/vendor/@material-ui/icons/src/ModeComment';
import classNames from 'classnames';
import { Badge } from "@/components/widgets/Badge";
import some from 'lodash/some';
import { useIsAboveBreakpoint } from '../hooks/useScreenWidth';
import { useDialog } from '../common/withDialog';
import { useApolloClient } from '@apollo/client/react';
import { useQuery } from "@/lib/crud/useQuery";
import { getFragmentDocument, gql } from "@/lib/generated/gql-codegen";
import LWDialog from "../common/LWDialog";
import { SideItem } from "../contents/SideItems";
import SideItemLine from "../contents/SideItemLine";
import LWPopper from "../common/LWPopper";
import LWClickAwayListener from "../common/LWClickAwayListener";
import CommentWithReplies from "./CommentWithReplies";
import SeeInContextLink from "./SeeInContextLink";
import { PrimaryCommentPoolContext, usePrimaryCommentPool } from "./CommentPool/CommentPoolContext";

const SIDE_COMMENT_ICON_WRAPPER_CLASSES = "pl-2 text-grey-alpha/20 print:hidden";
const SIDE_COMMENT_ICON_CLASSES = "SideCommentIcon-sideCommentIcon cursor-pointer pt-1 whitespace-nowrap hover:text-grey-alpha/30 [&_svg]:h-[17px]";

const BadgeWrapper = ({commentCount, children}: {
  commentCount: number,
  children: React.ReactNode
}) => {
  if (commentCount>1) {
    return <Badge
      badgeClassName="text-[12px] text-dim45!"
      badgeContent={commentCount}
    >{children}</Badge>
  } else {
    return <>{children}</>
  }
}

export const SideCommentIcon = ({commentIds, post}: {
  commentIds: string[]
  post: PostsList
}) => {
  const isMobile = !useIsAboveBreakpoint("sm");
  if (isMobile) {
    return <SideCommentIconMobile commentIds={commentIds} post={post} />;
  } else {
    return <SideCommentIconDesktop commentIds={commentIds} post={post} />;
  }
}

export const SideCommentDialog = ({ commentIds, post, onClose }: {
  commentIds: string[]
  post: PostsList,
  onClose: () => void,
}) => {
  return <LWDialog open onClose={onClose} paperClassName="mx-[18px]! my-12">
    <SideCommentHover commentIds={commentIds} post={post} closeDialog={onClose} />
  </LWDialog>;
}

const SideCommentIconMobile = ({commentIds, post}: {
  commentIds: string[]
  post: PostsList
}) => {
  const { openDialog } = useDialog();
  const primaryCommentPool = usePrimaryCommentPool();

  const openModal = () => {
    openDialog({
      name: 'SideCommentDialog',
      // Dialogs aren't rendered inside the page that opened them
      contents: ({onClose}) => <PrimaryCommentPoolContext.Provider value={primaryCommentPool}>
        <SideCommentDialog
          onClose={onClose}
          commentIds={commentIds}
          post={post}
        />
      </PrimaryCommentPoolContext.Provider>
    });
  };
  
  return <SideItem options={{
    format: "icon"
  }}>
    <div className={SIDE_COMMENT_ICON_WRAPPER_CLASSES} onClick={openModal}>
      <span className={SIDE_COMMENT_ICON_CLASSES}>
        <SideItemLine colorClass="bg-always-primary"/>
      </span>
    </div>
  </SideItem>
}

const SideCommentIconDesktop = ({commentIds, post}: {
  commentIds: string[]
  post: PostsList
}) => {
  const {eventHandlers, hover, anchorEl} = useHover();
  
  // Three-state pinning: open, closed, or auto ("auto" means visible
  // if the mouse is over the icon.) This is so that if you click on the
  // icon again when it's pinned open, it closes, and stays closed until
  // you move the mouse away and re-hover the same elmeent.
  const [pinned, setPinned] = useState<"open"|"closed"|"auto">("auto")
  
  const onClick = () => {
    if (pinned==="open") {
      setPinned("closed");
    } else {
      setPinned("open");
      //setSideCommentsActive(true);
    }
  }
  const onMouseLeave = () => {
    if (pinned==="closed")
      setPinned("auto");
  }
  const onClickAway = (ev: ClickAwayEvent) => {
    const isClickOnIcon = some(
      ev.composedPath(),
      (element: Element) => element.classList?.contains("SideCommentIcon-sideCommentIcon")
    );
    if (!isClickOnIcon) {
      setPinned("auto");
    }
  }
  
  const isOpen = (pinned==="open" || (pinned==="auto" && hover));
  
  return <SideItem options={{
    format: "icon"
  }}>
    <div className={SIDE_COMMENT_ICON_WRAPPER_CLASSES} onMouseLeave={onMouseLeave}>
      <span {...eventHandlers}
        onClick={onClick}
        className={SIDE_COMMENT_ICON_CLASSES}
      >
        <span className="hidden sm:block">
          <BadgeWrapper commentCount={commentIds.length}>
            <CommentIcon className={classNames(pinned==="open" && "text-grey-alpha/50")} />
          </BadgeWrapper>
          {isOpen && <span className="absolute -top-0.5 left-9 inline-block font-sans text-[13px] text-dim45">
            Click to {pinned==="open" ? "close" : "pin"}
          </span>}
          {isOpen && <span className="absolute top-0 left-0 inline-block h-[30px] w-[350px]"/>}
        </span>
      </span>
      <LWPopper
        open={isOpen} anchorEl={anchorEl}
        className="z-side-comment-box w-[350px]"
        clickable={true}
        allowOverflow={true}
        placement={"bottom-start"}
      >
        <LWClickAwayListener onClickAway={onClickAway}>
          <SideCommentHover post={post} commentIds={commentIds}/>
        </LWClickAwayListener>
      </LWPopper>
    </div>
  </SideItem>
}

const SideCommentHover = ({commentIds, post, closeDialog}: {
  commentIds: string[],
  post: PostsList,
  closeDialog?: () => void,
}) => {
  // If there's only one comment (not counting replies to that comment), don't
  // truncate it with a read more.
  const dontTruncateRoot = (commentIds.length === 1); 
  
  return <div>
    {commentIds.map(commentId =>
      <SideCommentSingle
        key={commentId}
        commentId={commentId}
        post={post}
        dontTruncateRoot={dontTruncateRoot}
        closeDialog={closeDialog}
      />
    )}
  </div>
}

const SideCommentSingleQuery = gql(`
  query SideCommentSingle($commentId: String!) {
    comment(input: { selector: { _id: $commentId } }) {
      result {
        ...CommentWithRepliesFragment
      }
    }
  }
`);

const SideCommentSingle = ({commentId, post, dontTruncateRoot=false, closeDialog}: {
  commentId: string,
  post: PostsList,
  dontTruncateRoot?: boolean,
  closeDialog?: () => void,
}) => {
  const hoverColor = useThemeColor((theme) => theme.palette.blockquoteHighlight.commentHovered);

  const apolloClient = useApolloClient();

  const cachedComment = apolloClient.cache.readFragment({
    fragment: getFragmentDocument("CommentsList"),
    fragmentName: "CommentsList",
    id: `Comment:`+commentId,
  });

  const { data: fetchedResult } = useQuery(SideCommentSingleQuery, {
    variables: { commentId },
  });

  const fetchedComment = fetchedResult?.comment?.result;

  const bestComment = fetchedComment ?? cachedComment;

  const optimisticComment = bestComment
    ? {
      ...bestComment,
      post: post,
      tag: null,
      latestChildren: fetchedComment?.latestChildren ?? [],
    }
    : null;

  const [hoveredBlockquoteId,setHoveredBlockquoteId] = useState<string|null>(null);
  const rootDivRef = useRef<HTMLDivElement|null>(null);
  
  useEffect(() => {
    const rootDiv = rootDivRef.current;
    if (!rootDiv) return;
    
    const listener = (ev: MouseEvent) => {
      let newBlockquoteId: string|null = null;
      const hoveredElementPath = ev.composedPath();
      
      for (let pos of hoveredElementPath) {
        if ((pos as HTMLElement).tagName === 'BLOCKQUOTE') {
          // TODO: this isn't distinguishing between the comment and its children, and isn't distinguishing between blockquotes within that comment
          newBlockquoteId = `blockquote_${commentId}_1`;
          break;
        }
      }
      
      if (newBlockquoteId !== hoveredBlockquoteId) {
        setHoveredBlockquoteId(newBlockquoteId);
      }
    };
    
    rootDiv.addEventListener('mousemove', listener);
    return () => {
      rootDiv!.removeEventListener('mousemove', listener);
    }
  // Ignoring exhaustive-deps warning because it incorrectly thinks that
  // `rootDivRef.current` shouldn't be a dependency (but taking it out
  // as a dependency does in fact break the functionality.)
  //   eslint-disable-next-line react-hooks/exhaustive-deps
  }, [commentId, hoveredBlockquoteId, rootDivRef.current]);
  
  if (!optimisticComment) return null;
  
  return <div ref={rootDivRef}>
    {hoverColor && <style>
      {`.blockquote_${commentId}_1 {
          background: ${hoverColor};
      }`}
    </style>}
    <CommentWithReplies
      comment={optimisticComment} post={post}
      treeOptions={{
        showPostTitle: false,
        showCollapseButtons: false,
        replaceReplyButtonsWith: (comment) =>
          <SeeInContextLink comment={comment} className="pt-1 pb-2 text-dim" onClick={closeDialog} />,
        hideActionsMenu: true,
        isSideComment: true,
      }}
      forceUnTruncated={dontTruncateRoot}
    />
  </div>
}
