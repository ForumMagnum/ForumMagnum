import React, { useRef, useState } from 'react';
import { registerComponent } from '../../lib/vulcan-lib/components';
import classNames from 'classnames';
import withErrorBoundary from '../common/withErrorBoundary';
import { useCurrentUser } from '../common/withUser';
import ProfilePhoto from './ProfilePhoto';
import { isFriendlyUI } from '../../themes/forumTheme';
import { Typography } from "../common/Typography";
import UsersName from "../users/UsersName";
import MetaInfo from "../common/MetaInfo";
import FormatDate from "../common/FormatDate";
import { ContentItemBody } from "../contents/ContentItemBody";
import { getVotingSystemByName } from "../../lib/voting/getVotingSystem";
import { useVote } from "../votes/withVote";
import InlineReactSelectionWrapper from "../votes/lwReactions/InlineReactSelectionWrapper";
import type { ContentItemBodyImperative, ContentReplacedSubstringComponentInfo } from "../contents/contentBodyUtil";
import { messageBottomComponents } from '@/lib/voting/votingSystemComponents';
import HoveredReactionContextProvider from '../votes/lwReactions/HoveredReactionContextProvider';
import { useHover } from '../common/withHover';
import type { MessageVotingBottomComponent } from '@/lib/voting/votingSystemTypes';
import { SideItemsSidebar } from '../contents/SideItems';
import { useContentStylesClassName } from '@/components/common/ContentStyles';

/**
 * Display of a single message in the Conversation Wrapper
*/
const MessageItem = ({message, highlight=false, showFullWidth=false}: {
  message: messageListFragment,
  highlight?: boolean,
  showFullWidth?: boolean,
}) => {
  const contentClassName = useContentStylesClassName("comment");
  const currentUser = useCurrentUser();
  const [selection, setSelection] = useState<{ text: string, disabled: boolean }>();
  const { html = "" } = message?.contents || {}

  
  const isCurrentUser = (currentUser && message.user) && currentUser._id === message.user._id

  const votingSystem = getVotingSystemByName("namesAttachedReactions");
  const voteProps = useVote(message, "Messages", votingSystem);
  const messageBodyRef = useRef<ContentItemBodyImperative|null>(null);
  const { hover, eventHandlers } = useHover();

  if (!message) return null;
  if (!html) return null

  const colorClassName = classNames(isCurrentUser && "text-grey-alpha/93")

  let profilePhoto: React.ReactNode|null = null;
  if (!isCurrentUser && isFriendlyUI()) {
    profilePhoto = <ProfilePhoto user={message.user} className="self-end [grid-area:image]" />
  }

  let highlights: ContentReplacedSubstringComponentInfo[]|undefined = undefined;
  if (voteProps && votingSystem?.getMessageHighlights) {
    highlights = votingSystem.getMessageHighlights({message, voteProps});
  }

  const VoteBottomComponent: MessageVotingBottomComponent | null = messageBottomComponents[votingSystem.name]?.() ?? null;

  const bodyElement = <ContentItemBody
    ref={messageBodyRef}
    dangerouslySetInnerHTML={{__html: html}}
    className={classNames(
      // Workaround to make sure links don't overflow the message box
      "[&_.LWTooltip-root]:inline [&_a]:wrap-break-word [&_a]:whitespace-normal [&_img]:max-w-full",
      contentClassName,
    )}
    description={`message ${message._id}`}
    replacedSubstrings={highlights}
    invertSubstitutionColors={!!isCurrentUser}
  />;
  
  return (
    <span className={classNames("flex w-full", isCurrentUser && "justify-end")} {...eventHandlers}>
    {isCurrentUser && <span className="mr-5">
      <SideItemsSidebar/>
    </span>}
    <div className={classNames(
      "mb-3",
      isFriendlyUI() ? "grid grid-cols-[36px_minmax(100px,100%)] [grid-template-areas:'image_message'] max-sm:grid-cols-[26px_minmax(100px,100%)]" : "w-fit",
      isFriendlyUI() && !isCurrentUser && "gap-x-2.5",
      showFullWidth && "max-w-full",
      !showFullWidth && (isFriendlyUI() ? "max-w-[95%]" : "max-w-[60%] max-sm:max-w-[80%]"),
    )}>
      {profilePhoto}
      <HoveredReactionContextProvider voteProps={voteProps}>
        <div className="relative [grid-area:message]">
          <Typography variant="body2" className={classNames(
            "grow rounded-[5px] px-3 py-2 wrap-break-word whitespace-normal",
            !isCurrentUser && !highlight && "bg-grey-200",
            highlight && !isCurrentUser && "bg-grey-500",
            isCurrentUser && "ml-3 scheme-dark dark:scheme-light",
            // The current user's messages set the opposite color-scheme from the page, and
            // light-dark() resolves against the element's own color-scheme. So these
            // colors are written with the dark-scheme variant being the one shown in the
            // light theme.
            isCurrentUser && (highlight ? "bg-[light-dark(#a3a3a3,#9e9e9e)]" : "bg-[light-dark(#d5d5d5,#616161)]"),
          )}>
            <div className="mb-1">
              {message.user && <span className="mr-1.5 font-semibold">
                <span className={colorClassName}><UsersName user={message.user}/></span>
              </span>}
              <span>{" " /* Explicit space (rather than just padding/margin) for copy-paste purposes */}</span>
              {message.createdAt && <MetaInfo>
                <span className={colorClassName}><FormatDate date={message.createdAt}/></span>
              </MetaInfo>}
            </div>

            {votingSystem.hasInlineReacts ? <InlineReactSelectionWrapper
              contentRef={messageBodyRef}
              voteProps={voteProps}
              styling={isCurrentUser ? "messageLeft" : "messageRight"}
              setSelection={setSelection}
            >
                {bodyElement}
              </InlineReactSelectionWrapper>
            : bodyElement}
          </Typography>
          
          {VoteBottomComponent && (
            <VoteBottomComponent
              voteProps={voteProps}
              invertColors={!!isCurrentUser}
              isCurrentUser={!!isCurrentUser}
              showReactionButton={hover || !!selection}
              selection={selection}
            />
          )}
        </div>
      </HoveredReactionContextProvider>
    </div>
    {!isCurrentUser && <SideItemsSidebar/>}
    </span>
  )
}


export default registerComponent('MessageItem', MessageItem, {
  hocs: [withErrorBoundary]
});
