import React, { useEffect, useState, useRef } from 'react';
import moment from '../../../lib/moment-timezone';
import { useTracking } from "../../../lib/analyticsEvents";
import makeUrls from './makeUrls';
import classNames from 'classnames';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import LWTooltip from "../../common/LWTooltip";
import LWPopper from "../../common/LWPopper";
import Loading from "../../vulcan-core/Loading";

const PostsPlaintextDescriptionQuery = gql(`
  query AddToCalendarButton($documentId: String) {
    post(input: { selector: { documentId: $documentId } }) {
      result {
        ...PostsPlaintextDescription
      }
    }
  }
`);

const OPTION_CLASSES = "block px-3 py-1.5 whitespace-nowrap";

const AddToCalendarIcon = ({className=''}) => {
  return <svg viewBox="207.59 11.407 18.981 20.638" xmlns="http://www.w3.org/2000/svg" className={className}>
    <path d="M 225.59 21.407 L 225.59 15.407 C 225.59 14.307 224.69 13.407 223.59 13.407 L 222.59 13.407 L 222.59 11.407 L 220.59 11.407 L 220.59 13.407 L 212.59 13.407 L 212.59 11.407 L 210.59 11.407 L 210.59 13.407 L 209.59 13.407 C 208.49 13.407 207.59 14.307 207.59 15.407 L 207.59 29.407 C 207.59 30.507 208.49 31.407 209.59 31.407 L 216.59 31.407 L 216.59 29.407 L 209.59 29.407 L 209.59 19.407 L 223.59 19.407 L 223.59 21.407 L 225.59 21.407 Z"/>
    <path d="M 226.571 27.045 L 226.571 29.045 L 223.571 29.045 L 223.571 32.045 L 221.571 32.045 L 221.571 29.045 L 218.571 29.045 L 218.571 27.045 L 221.571 27.045 L 221.571 24.045 L 223.571 24.045 L 223.571 27.045 L 226.571 27.045 Z"/>
  </svg>
}

interface AddToCalendarButtonProps {
  post: PostsList|PostsWithNavigation|PostsWithNavigationAndRevision|(PostsEdit & { contentsExcerpt?: PostsWithNavigation['contentsExcerpt']}),
  label?: string,
  hideTooltip?: boolean,
  hideIcon?: boolean,
  iconClassName?: string,
};

const AddToCalendarButton = (props: AddToCalendarButtonProps) => {
  if (!props.post.startTime) {
    return null;
  }
  
  return <AddToCalendarButtonInner {...props}/>
}
const AddToCalendarButtonInner = ({post, label, hideTooltip, hideIcon, iconClassName}: AddToCalendarButtonProps) => {
  const { captureEvent } = useTracking()
  const [open, setOpen] = useState(false)
  const buttonRef = useRef(null)
  
  // close the dropdown when clicking on the page
  useEffect(() => {
    if (open) {
      const onClose = () => setOpen(false)
      document.addEventListener("click", onClose)
      return () => document.removeEventListener("click", onClose)
    }
  }, [open, setOpen])
  
  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
    if (!open) {
      captureEvent('addToCalendarClicked')
    }
    setOpen(!open)
  }
  // we use the Facebook link as the default event details text
  let eventDetails = post.facebookLink ?? null;
  // we try to use plaintextDescription instead if possible
  // (only PostsList should be missing the plaintextDescription, so we pull that in)
  const { data: rawData, loading } = useQuery(PostsPlaintextDescriptionQuery, {
    variables: { documentId: post._id },
    skip: !open || !post.contentsExcerpt || ('plaintextDescription' in post.contentsExcerpt),
  });
  const data = rawData?.post?.result;
  
  if (data) {
    eventDetails = data.contentsExcerpt?.plaintextDescription || eventDetails;
  } else if (post.contentsExcerpt && 'plaintextDescription' in post.contentsExcerpt) {
    eventDetails = post.contentsExcerpt.plaintextDescription || eventDetails;
  }
  
  const endTime = post.endTime ? moment(post.endTime) : moment(post.startTime).add(1, 'hour')
  
  // build the links for different calendars
  const urls = makeUrls({
    name: post.title,
    details: eventDetails,
    location: (post.onlineEvent ? post.joinEventLink : post.location) ?? null,
    startsAt: moment(post.startTime).format(),
    endsAt: endTime.format()
  })
  
  const calendarIconNode = (
    <div className="relative text-left">
      <button ref={buttonRef} className="inline-flex bg-transparent align-text-bottom text-[14px]! text-grey-600 [font:inherit] hover:opacity-50" onClick={handleClick}>
        {!hideIcon && <AddToCalendarIcon className={classNames("h-4 fill-grey-600", iconClassName)} />}
        {label && (
          <span className="ml-2">
            {label}
          </span>
        )}
      </button>
      <LWPopper open={open} anchorEl={buttonRef.current} placement="bottom-start">
        <div className="rounded-[4px] bg-panel-default px-0 py-1 text-grey-700 shadow-[0_1px_3px_--alpha(var(--lw-color-grey-alpha)/20%)]">
          {loading ? <Loading /> : <>
            <a href={urls.google} target="_blank" rel="noopener noreferrer" className={OPTION_CLASSES}>
              Google
            </a>
            <a download="download" href={urls.ics} className={OPTION_CLASSES}>
              Apple Calendar
            </a>
            <a download="download" href={urls.ics} className={OPTION_CLASSES}>
              Outlook
            </a>
            <a href={urls.outlook} target="_blank" rel="noopener noreferrer" className={OPTION_CLASSES}>
              Outlook Web App
            </a>
          </>}
        </div>
      </LWPopper>
    </div>
  );
  
  if (hideTooltip) {
    return calendarIconNode;
  }
  
  return (
    <LWTooltip title="Add to calendar" placement="left">
      {calendarIconNode}
    </LWTooltip>
  )
};

export default AddToCalendarButton;
