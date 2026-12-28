import React from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import ModerationUserContentItem from './ModerationUserContentItem';
import type { InboxAction } from './inboxReducer';
import { isMapPin, isOwnContent, type ModerationContentItem } from './helpers';
import { ModerationMapPinListItem } from './ModerationMapPin';

const styles = defineStyles('ModerationContentList', (theme: ThemeType) => ({
  root: {
    backgroundColor: theme.palette.background.paper,
    borderRight: theme.palette.border.normal,
    overflowY: 'auto',
    height: 'fit-content',
  },
  header: {
    padding: '12px 20px',
    borderBottom: theme.palette.border.normal,
    position: 'sticky',
    top: 0,
    backgroundColor: theme.palette.background.paper,
    zIndex: 1,
  },
  title: {
    ...theme.typography.commentStyle,
    fontSize: 14,
    fontWeight: 600,
    textTransform: 'uppercase',
    color: theme.palette.grey[600],
    letterSpacing: '0.5px',
  },
  count: {
    fontSize: 13,
    color: theme.palette.grey[600],
    marginLeft: 4,
  },
  list: {
    // No padding - items will have their own spacing
  },
  empty: {
    padding: 40,
    textAlign: 'center',
    color: theme.palette.grey[600],
    fontSize: 14,
  },
}));

const ModerationContentList = ({
  userId,
  items,
  title,
  focusedItemId,
  runningLlmCheckId,
  appealStatusByContentId,
  dispatch,
}: {
  userId: string;
  items: ModerationContentItem[];
  title: string;
  focusedItemId: string | null;
  runningLlmCheckId: string | null;
  appealStatusByContentId: ReadonlyMap<string, RejectionAppealStatus>;
  dispatch: React.ActionDispatch<[action: InboxAction]>;
}) => {
  const classes = useStyles(styles);

  return (
    <div className={classes.root}>
      <div className={classes.header}>
        <span className={classes.title}>
          {title}
          <span className={classes.count}>({items.length})</span>
        </span>
      </div>
      {items.length === 0 ? (
        <div className={classes.empty}>
          No {title.toLowerCase()}
        </div>
      ) : (
        <div className={classes.list}>
          {items.map((item, idx) => (
            isMapPin(item)
              ? <ModerationMapPinListItem
                key={item._id}
                item={item}
                isFocused={item._id === focusedItemId}
                onOpen={() => dispatch({ type: 'OPEN_CONTENT', contentIndex: idx })}
              />
              : <ModerationUserContentItem
                key={item._id}
                item={item}
                isFocused={item._id === focusedItemId}
                isCoauthored={!isOwnContent(item, userId)}
                isRunningLlmCheck={item._id === runningLlmCheckId}
                onOpen={() => dispatch({ type: 'OPEN_CONTENT', contentIndex: idx })}
                onReject={() => dispatch({ type: 'OPEN_CONTENT', contentIndex: idx, sidebarTab: 'reject' })}
                appealStatus={appealStatusByContentId.get(item._id)}
                dispatch={dispatch}
              />
          ))}
        </div>
      )}
    </div>
  );
};

export default ModerationContentList;
