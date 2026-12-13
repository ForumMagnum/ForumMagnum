import Button from '@/lib/vendor/@material-ui/core/src/Button';
import React, { useCallback, useEffect, useState } from 'react';
import classNames from 'classnames';
import { userCanCancelRsvp, type RSVPType } from "@/lib/collections/posts/helpers";
import { useLocation } from '../../../lib/routeUtil';
import { useDialog } from '../../common/withDialog';
import { useMessages } from '../../common/withMessages';
import { useCurrentUser } from '../../common/withUser';
import RSVPForm from './RSVPForm';
import { RsvpResponse, responseToText } from '@/lib/collections/posts/constants';
import CheckCircleOutlineIcon from '@/lib/vendor/@material-ui/icons/src/CheckCircleOutline';
import HelpOutlineIcon from '@/lib/vendor/@material-ui/icons/src/HelpOutline';
import HighlightOffIcon from '@/lib/vendor/@material-ui/icons/src/HighlightOff';
import { useMutation } from "@apollo/client/react";
import { gql } from '@/lib/generated/gql-codegen';
import groupBy from "lodash/groupBy";
import mapValues from "lodash/mapValues";
import ContentStyles from "../../common/ContentStyles";
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import { safeForDarkMode } from '@/components/hooks/defineStyles';
import { breakpoints } from '@/lib/breakpoints';

const maybeColor = safeForDarkMode("#d59c00");

const CancelRSVPToEventMutation = gql(`
  mutation CancelRSVPToEvent($postId: String, $name: String, $userId: String) {
    CancelRSVPToEvent(postId: $postId, name: $name, userId: $userId) {
      ...PostsDetails
    }
  }
`);

const RestoreRSVPToEventMutation = gql(`
  mutation RestoreRSVPToEvent($postId: String!, $rsvp: RSVPInput!) {
    RestoreRSVPToEvent(postId: $postId, rsvp: $rsvp) {
      ...PostsDetails
    }
  }
`);

const styles = defineStyles("RSVPs", (theme: ThemeType) => ({
  body: {
    marginBottom: 48
  },
  rsvpItem: {
    width:  "25%",
    display: "inline-block",
    marginRight: 16,
    paddingTop: 4,
    paddingBottom: 4,
    padding: 8,
    verticalAlign: "top",
    ...theme.typography.body2,
    ...theme.typography.commentStyle,
    [breakpoints.down('sm')]: {
      width: "33.3%"
    },
    [breakpoints.down('xs')]: {
      width: "50%"
    }
  },
  rsvpItemCancelling: {
    opacity: 0.5,
  },
  response: {
    marginTop: -4,
    ...theme.typography.smallText
  },
  rsvpBlock: {
    marginTop: 10,
    marginBottom: 10
  },
  rsvpCounts: {
    marginTop: 10,
    marginBottom: 10,
    ...theme.typography.body2,
    ...theme.typography.commentStyle,
  },
  rsvpCount: {
    marginLeft: 10,
  },
  buttons: {
    [breakpoints.down('xs')]: {
      display: "grid",
      gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
      gap: 6,
      "& button": {
        margin: 0,
        minHeight: 40,
        textTransform: "none",
        padding: "6px 2px",
        fontSize: 13,
      },
    },
  },
  button: {},
  goingButton: {
    color: theme.palette.primary.main,
    borderColor: theme.palette.primary.main,
    marginRight: 8
  },
  maybeButton: {
    color: maybeColor,
    borderColor: maybeColor,
    marginRight: 8
  },
  cantGoButton: {
    color: theme.palette.grey[800]
  },
  email: {
    ...theme.typography.smallText,
    color: theme.palette.text.dim3,
    marginLeft: 24
  },
  remove: {
    color: theme.palette.grey[500],
    marginLeft: 12,
    cursor: "pointer",
    position: "relative",
    top: -2
  },
  rsvpName: {
    position: "relative",
    top: -1
  },
  topRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    [breakpoints.down('xs')]: {
      display: "block"
    },
  },
  rsvpMessage: {
    fontStyle: "italic",
  },
}));

const RSVPs = ({post}: {
  post: PostsWithNavigation|PostsWithNavigationAndRevision,
}) => {
  const classes = useStyles(styles);
  const { openDialog } = useDialog()
  const { query } = useLocation()
  const currentUser = useCurrentUser()
  const openRSVPForm = useCallback((initialResponse: string) => {
    openDialog({
      name: "RSVPForm",
      contents: ({onClose}) => <RSVPForm
        onClose={onClose}
        post={post}
        initialResponse={initialResponse}
      />
    })
  }, [post, openDialog])
  useEffect(() => {
    if(query.rsvpDialog) {
      openRSVPForm("yes")
    }
  })
  const { flash } = useMessages()
  const [cancelMutation] = useMutation(CancelRSVPToEventMutation)
  const [restoreMutation] = useMutation(RestoreRSVPToEventMutation)
  const [cancellingRsvp, setCancellingRsvp] = useState<RSVPType|null>(null)

  const restoreRSVP = async (rsvp: RSVPType) => {
    try {
      await restoreMutation({variables: {postId: post._id, rsvp}})
    } catch (error) {
      flash({messageString: error.message, type: "error"})
    }
  }
  const cancelRSVP = async (rsvp: RSVPType) => {
    setCancellingRsvp(rsvp)
    try {
      await cancelMutation({variables: {postId: post._id, name: rsvp.name, userId: rsvp.userId}})
      flash({messageString: `Removed ${rsvp.name}'s RSVP`, action: () => void restoreRSVP(rsvp)})
    } catch (error) {
      flash({messageString: error.message, type: "error"})
    } finally {
      setCancellingRsvp(null)
    }
  }

  const rsvpCounts: Partial<Record<RsvpResponse,number>> = mapValues(groupBy(post.rsvps, rsvp => rsvp.response), rsvps=>rsvps.length);

  return <ContentStyles contentType="post" className={classes.body}>
    <div className={classes.topRow}>
      <span className={classes.rsvpMessage}>
        The host has requested RSVPs for this event
      </span>
      <span className={classes.buttons}>
        <Button color="primary" variant="outlined" className={classes.goingButton} onClick={() => openRSVPForm("yes")}>
          <ResponseIcon response="yes" /> Going
        </Button>
        <Button variant="outlined" className={classes.maybeButton} onClick={() => openRSVPForm("maybe")}>
          <ResponseIcon response="maybe" /> Maybe
        </Button>
        <Button variant="outlined" className={classes.button} onClick={() => openRSVPForm("no")}>
          <ResponseIcon response="no" /> Can't Go
        </Button>
      </span>
    </div>
    {post.isEvent && !!post.rsvps?.length && <>
      <div className={classes.rsvpCounts}>
        {Object.keys(responseToText).map((response: RsvpResponse) => <span key={response} className={classes.rsvpCount}>
          <ResponseIcon response={response} />
          {rsvpCounts[response]??0} {responseToText[response]}
        </span>)}
      </div>
      <div className={classes.rsvpBlock}>
        {post.rsvps.map((rsvp: RSVPType) => {
          const canCancel = userCanCancelRsvp(currentUser, post, rsvp) && !cancellingRsvp
          return <span className={classNames(classes.rsvpItem, rsvp === cancellingRsvp && classes.rsvpItemCancelling)} key={`${rsvp.name}-${rsvp.response}`}>
            <div>
              <ResponseIcon response={rsvp.response}/>
              <span className={classes.rsvpName}>{rsvp.name}</span>
              {canCancel && <span className={classes.remove} onClick={() => cancelRSVP(rsvp)}>
                {"x"}
              </span>}
            </div>
            {currentUser?._id === post.userId && <div className={classes.email}>
              {rsvp.email}
            </div>}
        </span>
        })}
      </div>
    </>}
  </ContentStyles>;
}

const responseIconStyles = defineStyles("ResponseIcon", (theme: ThemeType) => ({
  goingIcon: {
    height: 14,
    color: theme.palette.primary.main
  },
  maybeIcon: {
    height: 14,
    color: maybeColor
  },
  noIcon: {
    height: 14,
    color: theme.palette.grey[500]
  },
}));

export function ResponseIcon({response}: {
  response: RsvpResponse
}) {
  const classes = useStyles(responseIconStyles);
  switch (response) {
    case "yes":
      return <CheckCircleOutlineIcon className={classes.goingIcon} />
    case "maybe":
      return <HelpOutlineIcon className={classes.maybeIcon} />
    case "no":
      return <HighlightOffIcon className={classes.noIcon} />
    default:
      return <></>
  }
}

export default RSVPs;


