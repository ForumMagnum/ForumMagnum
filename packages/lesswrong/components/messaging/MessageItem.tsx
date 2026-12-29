import React, { useRef, useState } from 'react';
import { registerComponent } from '../../lib/vulcan-lib/components';
import classNames from 'classnames';
import withErrorBoundary from '../common/withErrorBoundary';
import { useCurrentUser } from '../common/withUser';
import ProfilePhoto, { PROFILE_IMG_DIAMETER, PROFILE_IMG_DIAMETER_MOBILE } from './ProfilePhoto';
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
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';
import { invertHexColor } from '@/themes/colorUtil';
import { breakpoints } from '@/lib/breakpoints';
import { getClassName } from '@/lib/jssStyles';
import type { LWTooltipStyles } from '@/components/common/LWTooltip';

// The current user's messages set the opposite color-scheme from the page, and
// light-dark() resolves against the element's own color-scheme. So these
// colors are written with the dark-scheme variant being the one shown in the
// light theme.
const oppositeSchemeColor = (lightThemeColor: string) => `light-dark(${invertHexColor(lightThemeColor)},${lightThemeColor})`;

const styles = defineStyles('MessageItem', (theme: ThemeType) => ({
  hoverWrapper: {
    width: '100%',
    display: 'flex',
  },
  root: {
    marginBottom:12,
  },
  rootWithImages: {
    maxWidth: '95%',
    display: 'grid',
    columnGap: 10,
    gridTemplateColumns: `${PROFILE_IMG_DIAMETER}px minmax(100px, 100%)`,
    gridTemplateAreas: '"image message"',
    [breakpoints.down('xs')]: {
      gridTemplateColumns: `${PROFILE_IMG_DIAMETER_MOBILE}px minmax(100px, 100%)`,
    }
  },
  rootWithoutImages: {
    maxWidth: '60%',
    width: 'fit-content',
    [breakpoints.down('xs')]: {
      maxWidth: "80%",
    },
  },
  rootCurrentUser: {
    columnGap: 0,
  },
  fullWidth: {
    maxWidth: '100%',
  },
  messageWrapper: {
    position: 'relative',
    gridArea: 'message',
  },
  message: {
    backgroundColor: theme.palette.grey[200],
    "&$highlighted": {
      backgroundColor: theme.palette.grey[500],
    },
    paddingTop: 8,
    paddingBottom: 8,
    paddingLeft: 12,
    paddingRight: 12,
    borderRadius:5,
    wordWrap: "break-word",
    overflowWrap: "break-word",
    whiteSpace: "normal",
    flexGrow: 1,
  },
  highlighted: {},
  backgroundIsCurrent: {
    backgroundColor: oppositeSchemeColor('#616161'),
    colorScheme: theme.dark ? "light" : "dark",
    "&$highlighted": {
      backgroundColor: oppositeSchemeColor('#9e9e9e'),
    },
    marginLeft:12,
  },
  meta: {
    marginBottom: 4,
  },
  whiteMeta: {
    color: theme.palette.greyAlpha(.93),
  },
  messageBody: {
    '& a': {
      wordWrap: "break-word",
      overflowWrap: "break-word",
      whiteSpace: "normal",
    },
    '& img': {
      maxWidth: '100%',
    },
    // Workaround to make sure links don't overflow the message box
    [`& .${getClassName<LWTooltipStyles>("LWTooltip", "root")}`]: {
      display: 'inline',
    },
  },
  profileImg: {
    gridArea: 'image',
    alignSelf: 'flex-end'
  },
  username: {
    marginRight: 6,
    fontWeight: 600
  },
  bottom: {
    display: 'flex',
    justifyContent: 'flex-end',
  },
  currentUserHoverWrapper: {
    justifyContent: 'flex-end',
  },
  currentUserMessageReactSidebar: {
    marginRight: 20,
  }
}))

/**
 * Display of a single message in the Conversation Wrapper
*/
const MessageItem = ({message, highlight=false, showFullWidth=false}: {
  message: messageListFragment,
  highlight?: boolean,
  showFullWidth?: boolean,
}) => {
  const classes = useStyles(styles);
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

  const colorClassName = classNames({[classes.whiteMeta]: isCurrentUser})

  let profilePhoto: React.ReactNode|null = null;
  if (!isCurrentUser && isFriendlyUI()) {
    profilePhoto = <ProfilePhoto user={message.user} className={classes.profileImg} />
  }

  let highlights: ContentReplacedSubstringComponentInfo[]|undefined = undefined;
  if (voteProps && votingSystem?.getMessageHighlights) {
    highlights = votingSystem.getMessageHighlights({message, voteProps});
  }

  const VoteBottomComponent: MessageVotingBottomComponent | null = messageBottomComponents[votingSystem.name]?.() ?? null;

  const bodyElement = <ContentItemBody
    ref={messageBodyRef}
    dangerouslySetInnerHTML={{__html: html}}
    className={classNames(contentClassName, classes.messageBody)}
    description={`message ${message._id}`}
    replacedSubstrings={highlights}
    invertSubstitutionColors={!!isCurrentUser}
  />;
  
  return (
    <span className={classNames(classes.hoverWrapper, isCurrentUser && classes.currentUserHoverWrapper)} {...eventHandlers}>
    {isCurrentUser && <span className={classes.currentUserMessageReactSidebar}>
      <SideItemsSidebar/>
    </span>}
    <div className={classNames(
      classes.root,
      isFriendlyUI() ? classes.rootWithImages : classes.rootWithoutImages,
      isCurrentUser && classes.rootCurrentUser,
      showFullWidth && classes.fullWidth,
    )}>
      {profilePhoto}
      <HoveredReactionContextProvider voteProps={voteProps}>
        <div className={classes.messageWrapper}>
          <Typography variant="body2" className={classNames(classes.message, {
            [classes.backgroundIsCurrent]: isCurrentUser,
            [classes.highlighted]: highlight,
          })}>
            <div className={classes.meta}>
              {message.user && <span className={classes.username}>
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
