import React from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import FullscreenIcon from '@/lib/vendor/@material-ui/icons/src/Fullscreen';
import PersonIcon from '@/lib/vendor/@material-ui/icons/src/Person';
import HomeIcon from '@/lib/vendor/@material-ui/icons/src/Home';
import ClearIcon from '@/lib/vendor/@material-ui/icons/src/Clear';
import VisibilityOutlinedIcon from '@/lib/vendor/@material-ui/icons/src/VisibilityOutlined';
import { MANUAL_FLAG_ALERT } from '@/lib/collections/moderatorActions/constants';
import classNames from 'classnames';
import PostsPageWrapper from '@/components/posts/PostsPage/PostsPageWrapper';
import KeystrokeDisplay from './KeystrokeDisplay';
import ConcurrentModeratorChangeIndicator from './ConcurrentModeratorChangeIndicator';
import type { InboxAction } from './inboxReducer';
import { usePostReviewActions } from './usePostReviewActions';
import ModeratorCoreTagsChecklist from './ModeratorCoreTagsChecklist';
import LLMScoreBadge from './LLMScoreBadge';

const styles = defineStyles('ModerationPostSidebar', (theme: ThemeType) => ({
  root: {
    ...theme.typography.commentStyle,
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    overflow: 'hidden',
  },
  toolbar: {
    position: 'relative',
    flexShrink: 0,
    backgroundColor: theme.palette.background.paper,
  },
  fullscreenButton: {
    position: 'absolute',
    right: 4,
    top: 8,
    width: 32,
    height: 32,
    display: 'grid',
    placeItems: 'center',
    background: 'transparent',
    cursor: 'pointer',
    color: theme.palette.grey[500],
    '&:hover': { backgroundColor: theme.palette.grey[200] },
  },
  fullscreenToolbar: {
    containerType: 'inline-size',
    display: 'flex',
    alignItems: 'center',
    height: 44,
    borderBottom: theme.palette.border.normal,
    '& $fullscreenButton': {
      position: 'static',
      flexShrink: 0,
      order: 1,
      marginRight: 4,
      '@container (width < 925px)': { order: -1 },
    },
    '& $actionsSection': {
      display: 'flex',
      alignItems: 'center',
      whiteSpace: 'nowrap',
      gap: 6,
      overflowX: 'auto',
      flex: 1,
      minWidth: 0,
      height: '100%',
      padding: '0 0 0 8px',
      border: 'none',
      '& > *:not($tagsSection)': { flexShrink: 0 },
    },
    '& $tagsSection': {
      order: 1,
      margin: '0 0 0 auto',
      minHeight: 0,
      minWidth: 100,
      flexShrink: 1,
      overflowX: 'auto',
    },
    '& $buttonRow': { order: -1, flexWrap: 'nowrap', gap: 10 },
    '& $button': { padding: '5px 11px', gap: 2, fontSize: 12 },
    '& $buttonIcon': { display: 'none' },
    '@container (width < 1000px)': {
      '& $button': { padding: '5px 8px', fontSize: 11 },
      '& .TagsChecklist-tag, & .TagsChecklist-selectedTag': { padding: '4px 3px', fontSize: 11 },
    },
    '& $predictionBadge': { margin: 0, padding: '3px 5px', fontSize: 11 },
    '& $llmScoreBadge, & $buttonRow .KeystrokeDisplay-root': {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      minWidth: 15,
      height: 15,
      fontSize: 10,
      lineHeight: 1,
      padding: 0,
      margin: 0,
      borderRadius: 3,
    },
    '& $buttonRow .KeystrokeDisplay-root': { marginLeft: 3 },
    '& $tagsSection .KeystrokeDisplay-root': {
      minWidth: 0, marginLeft: 3, fontSize: 9, background: 'none', border: 'none', padding: 0, height: 'auto',
    },
  },
  actionsSection: {
    padding: 16,
    borderBottom: theme.palette.border.normal,
    backgroundColor: theme.palette.background.paper,
    flexShrink: 0,
  },
  predictionBadge: {
    display: 'inline-block',
    padding: '4px 10px',
    borderRadius: 4,
    fontSize: '0.85em',
    fontWeight: 500,
    marginBottom: 12,
  },
  predictionFrontpage: {
    backgroundColor: theme.palette.primary.light,
    color: theme.palette.primary.contrastText,
  },
  predictionPersonal: {
    backgroundColor: theme.palette.grey[300],
    color: theme.palette.grey[800],
  },
  predictionConfidence: {
    marginLeft: 4,
    opacity: 0.9,
  },
  tagsSection: {
    marginBottom: 12,
    minHeight: 64,
  },
  withFullscreenButton: {
    marginRight: 28,
  },
  buttonRow: {
    display: 'flex',
    gap: 8,
    flexWrap: 'wrap',
  },
  button: {
    fontSize: 13,
    padding: '6px 12px',
    minWidth: 'auto',
    display: 'flex',
    alignItems: 'center',
    gap: 4,
  },
  buttonActive: {
    backgroundColor: theme.palette.grey[300],
    '&:hover': {
      backgroundColor: theme.palette.grey[400],
    },
  },
  buttonIcon: {
    width: 14,
    marginRight: 4,
  },
  robotIcon: {
    width: 14,
    marginLeft: 4,
  },
  llmScoreBadge: {
    display: 'inline-block',
    padding: '4px 10px',
    borderRadius: 4,
    fontSize: '0.85em',
    fontWeight: 500,
    marginBottom: 12,
  },
  postWrapper: {
    flex: 1,
    overflow: 'auto',
    backgroundColor: theme.palette.background.pageActiveAreaBackground,
    paddingTop: 48
  },
  empty: {
    padding: 40,
    textAlign: 'center',
    color: theme.palette.grey[600],
    fontSize: 14,
  },
}));

const displayPredictionPercent = (prediction: FrontpageClassification): number => {
  const confidence = prediction.isFrontpage
    ? prediction.probability
    : 1 - prediction.probability;
  return Math.round(confidence * 100);
};

const ModerationPostSidebar = ({
  post,
  fullscreen,
  onToggleFullscreen,
  currentUser,
  dispatch,
}: {
  post: SunshinePostsList | null;
  fullscreen: boolean;
  onToggleFullscreen?: () => void;
  currentUser: UsersCurrent;
  dispatch: React.Dispatch<InboxAction>;
}) => {
  const classes = useStyles(styles);

  const { markAsPersonal, markAsFrontpage, moveToDraft, flagUser } = usePostReviewActions(post, currentUser, dispatch);

  if (!post) {
    return (
      <div className={classes.root}>
        <div className={classes.empty}>
          Select a post to review
        </div>
      </div>
    );
  }

  const toggleLabel = fullscreen ? 'Exit fullscreen' : 'Enter fullscreen';
  const prediction = post.frontpageClassification;
  const predictionName = prediction?.isFrontpage ? 'Frontpage' : 'Personal';
  const predictionAbbreviation = prediction?.isFrontpage ? 'FP' : 'P';
  const isFrontpaged = !!post.frontpageDate;

  const lastManualUserFlag = post.user?.moderatorActions?.find(
    action => action.type === MANUAL_FLAG_ALERT
  );
  const isUserAlreadyFlagged = post.user?.needsReview || lastManualUserFlag?.active;

  return (
    <div className={classes.root}>
      <ConcurrentModeratorChangeIndicator documentId={post._id} variant="banner" />
      <div className={classNames(classes.toolbar, { [classes.fullscreenToolbar]: fullscreen })}>
        {onToggleFullscreen && (
          <button type="button" title={toggleLabel} aria-label={toggleLabel} className={classes.fullscreenButton} onClick={onToggleFullscreen}>
            {fullscreen ? <ClearIcon /> : <FullscreenIcon />}
          </button>
        )}
        <div className={classes.actionsSection}>
          <div className={classNames(classes.tagsSection, { [classes.withFullscreenButton]: !!onToggleFullscreen })}>
            <ModeratorCoreTagsChecklist compact={fullscreen} post={post} dispatch={dispatch} />
          </div>

          {prediction && (
            <div
              className={classNames(
                classes.predictionBadge,
                {
                  [classes.predictionFrontpage]: prediction.isFrontpage,
                  [classes.predictionPersonal]: !prediction.isFrontpage,
                }
              )}
            >
              {fullscreen ? predictionAbbreviation : `Predicted: ${predictionName}`}
              <span className={classes.predictionConfidence}>
                ({displayPredictionPercent(prediction)}%)
              </span>
            </div>
          )}

          <LLMScoreBadge
            documentId={post._id}
            automatedContentEvaluations={post.automatedContentEvaluations}
            contentHtml={post.contents?.html ?? ''}
            contentType="Post"
            showWhenEmpty
            className={classes.llmScoreBadge}
          />

          <div className={classes.buttonRow}>
            <Button
              onClick={markAsPersonal}
              className={classNames(classes.button, { [classes.buttonActive]: !isFrontpaged })}
            >
              <PersonIcon className={classes.buttonIcon} />
              Personal
              <KeystrokeDisplay keystroke="P" withMargin />
            </Button>
            {post.submitToFrontpage && (
              <Button
                onClick={markAsFrontpage}
                className={classNames(classes.button, { [classes.buttonActive]: isFrontpaged })}
              >
                <HomeIcon className={classes.buttonIcon} />
                Frontpage
                <KeystrokeDisplay keystroke="F" withMargin />
              </Button>
            )}
            <Button onClick={moveToDraft} className={classes.button}>
              <ClearIcon className={classes.buttonIcon} />
              Draft
              <KeystrokeDisplay keystroke="D" withMargin />
            </Button>
            <Button
              onClick={flagUser}
              disabled={isUserAlreadyFlagged}
              className={classes.button}
            >
              <VisibilityOutlinedIcon className={classes.buttonIcon} />
              Flag User
              <KeystrokeDisplay keystroke="U" withMargin />
            </Button>
          </div>
        </div>
      </div>
      <div className={classes.postWrapper} key={post._id}>
        {/* Paging through posts to moderate them is not reading them: don't mark them read for the moderator. */}
        <PostsPageWrapper documentId={post._id} sequenceId={null} embedded recordView={false} />
      </div>
    </div>
  );
};

export default ModerationPostSidebar;
