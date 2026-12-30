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
import { safeForDarkMode } from '@/components/hooks/defineStyles';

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

const RSVPs = ({post}: {
  post: PostsWithNavigation|PostsWithNavigationAndRevision,
}) => {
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

  return <ContentStyles contentType="post" className="mb-12">
    <div className="flex items-center justify-between max-sm:block">
      <span className="italic">
        The host has requested RSVPs for this event
      </span>
      <span className="max-sm:block">
        <Button color="primary" variant="outlined" className="mr-2 border-primary-main text-primary-main" onClick={() => openRSVPForm("yes")}>
          <ResponseIcon response="yes" /> Going
        </Button>
        <Button variant="outlined" className={classNames("mr-2", safeForDarkMode("border-[#d59c00] text-[#d59c00]"))} onClick={() => openRSVPForm("maybe")}>
          <ResponseIcon response="maybe" /> Maybe
        </Button>
        <Button variant="outlined" onClick={() => openRSVPForm("no")}>
          <ResponseIcon response="no" /> Can't Go
        </Button>
      </span>
    </div>
    {post.isEvent && !!post.rsvps?.length && <>
      <div className="my-2.5 type-body2 type-comment">
        {Object.keys(responseToText).map((response: RsvpResponse) => <span key={response} className="ml-2.5">
          <ResponseIcon response={response} />
          {rsvpCounts[response]??0} {responseToText[response]}
        </span>)}
      </div>
      <div className="my-2.5">
        {post.rsvps.map((rsvp: RSVPType) => {
          const canCancel = userCanCancelRsvp(currentUser, post, rsvp) && !cancellingRsvp
          return <span className={classNames(
            "mr-4 inline-block w-[25%] px-2 py-1 align-top type-body2 type-comment max-md:w-[33.3%] max-sm:w-1/2",
            rsvp === cancellingRsvp && "opacity-50",
          )} key={`${rsvp.name}-${rsvp.response}`}>
            <div>
              <ResponseIcon response={rsvp.response}/>
              <span className="relative -top-px">{rsvp.name}</span>
              {canCancel && <span className="relative -top-0.5 ml-3 cursor-pointer text-grey-500" onClick={() => cancelRSVP(rsvp)}>
                {"x"}
              </span>}
            </div>
            {currentUser?._id === post.userId && <div className="ml-6 type-small-text text-grey-600">
              {rsvp.email}
            </div>}
        </span>
        })}
      </div>
    </>}
  </ContentStyles>;
}

export function ResponseIcon({response}: {
  response: RsvpResponse
}) {
  switch (response) {
    case "yes":
      return <CheckCircleOutlineIcon className="h-3.5 text-primary-main" />
    case "maybe":
      return <HelpOutlineIcon className={classNames("h-3.5", safeForDarkMode("text-[#d59c00]"))} />
    case "no":
      return <HighlightOffIcon className="h-3.5 text-grey-500" />
    default:
      return <></>
  }
}

export default RSVPs;


