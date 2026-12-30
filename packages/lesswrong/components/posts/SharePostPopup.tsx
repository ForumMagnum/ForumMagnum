import { useForumType } from '@/components/hooks/useForumType';
import React, { useRef, useEffect, useCallback, useState } from "react";
import { Paper } from '@/components/widgets/Paper';
import Button from "@/lib/vendor/@material-ui/core/src/Button";
import { useRerenderOnce } from "../hooks/useFirstRender";
import { postGetAbsolutePageUrl } from "../../lib/collections/posts/helpers";
import { useTracking } from "../../lib/analyticsEvents";
import { useMessages } from "../common/withMessages";
import { forumTitleSetting, siteImageSetting } from '@/lib/instanceSettings';
import { getPostDescription } from "./PostsPage/structuredData";
import classNames from "classnames";
import { getSiteUrl } from "../../lib/vulcan-lib/utils";
import LWPopper from "../common/LWPopper";
import { Typography } from "../common/Typography";
import ForumIcon from "../common/ForumIcon";
import SocialMediaIcon from "../icons/SocialMediaIcon";
import { safeForDarkMode } from '@/components/hooks/defineStyles';

const ANIMATION_DURATION = 300;

type ShareButtonProps = {
  label: string;
  icon: React.JSX.Element;
  clickAction?: () => void;
 };

const ShareButton = ({ label, icon, clickAction }: ShareButtonProps) => {
  return (
    <div className="flex flex-col">
      <div onClick={clickAction} className="mx-5 mt-5 mb-2 flex size-11 cursor-pointer flex-col items-center justify-center rounded-full bg-grey-110 fill-grey-1000 text-grey-1000 hover:bg-grey-300">
        {icon}
      </div>
      <div className="text-center text-[13px] font-medium text-grey-600">{label}</div>
    </div>
  );
};

const SharePostPopup = ({post, onClose}: {
  post: PostsWithNavigation | PostsWithNavigationAndRevision;
  onClose: () => void;
}) => {
  const { forumType } = useForumType();
  const anchorEl = useRef<HTMLDivElement | null>(null);
  const { captureEvent } = useTracking();
  const { flash } = useMessages();
  const [isClosing, setIsClosing] = useState(false);
  const urlHostname = new URL(getSiteUrl(forumType)).hostname;

  // Force rerender because the element we are anchoring to is created after the first render
  useRerenderOnce();

  useEffect(() => {
    // Create a fixed position element at the bottom right corner of the screen
    const fixedElement = document.createElement("div");
    fixedElement.style.position = "fixed";
    fixedElement.style.bottom = "80px"; // appear above intercom or cookie banner
    fixedElement.style.right = "16px";

    document.body.appendChild(fixedElement);
    anchorEl.current = fixedElement;

    // Remove on unmount
    return () => {
      document.body.removeChild(fixedElement);
    };
  }, []);

  const postUrl = (source: string) => `${postGetAbsolutePageUrl(post, forumType)}?utm_campaign=publish_share&utm_source=${source}`

  const copyLink = () => {
    captureEvent("sharePost", { pageElementContext: 'sharePostPopup', postId: post._id, option: "copyLink" });
    void navigator.clipboard.writeText(postUrl('link'));
    flash("Link copied to clipboard");
  };

  const openLinkInNewTab = (url: string) => {
    window.open(url, "_blank");
  };

  const siteName = forumTitleSetting.get(forumType);
  const linkTitle = `${post.title} - ${siteName}`;

  const shareToTwitter = () => {
    captureEvent("sharePost", { pageElementContext: 'sharePostPopup', postId: post._id, option: "twitter" });
    const tweetText = `${linkTitle} ${postUrl('twitter')}`;
    const destinationUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
    openLinkInNewTab(destinationUrl);
  };
  const shareToFacebook = () => {
    captureEvent("sharePost", { pageElementContext: 'sharePostPopup', postId: post._id, option: "facebook" });
    const destinationUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
      postUrl('facebook')
    )}&t=${encodeURIComponent(linkTitle)}`;
    openLinkInNewTab(destinationUrl);
  };
  const shareToLinkedIn = () => {
    captureEvent("sharePost", { pageElementContext: 'sharePostPopup', postId: post._id, option: "linkedIn" });
    const destinationUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(postUrl('linkedin'))}`;
    openLinkInNewTab(destinationUrl);
  };

  const shareButtons: ShareButtonProps[] = [
    { label: "Copy link", icon: <ForumIcon icon="Link" className="[--icon-size:20px]" />, clickAction: copyLink },
    {
      label: "Twitter",
      icon: <SocialMediaIcon className="size-5" name="twitter" />,
      clickAction: shareToTwitter,
    },
    {
      label: "Facebook",
      icon: <SocialMediaIcon className="size-5" name="facebook" />,
      clickAction: shareToFacebook,
    },
    {
      label: "LinkedIn",
      icon: <SocialMediaIcon className="size-5" name="linkedin" />,
      clickAction: shareToLinkedIn,
    },
  ];

  const onClickClose = useCallback(() => {
    setIsClosing(true); // Start animation

    // onClose actually unmounts the component.
    // Err on the side of unmounting early to avoid a flash of the component in the wrong position
    setTimeout(onClose, ANIMATION_DURATION * 0.9);
  }, [onClose]);

  return (
    <LWPopper open={true} anchorEl={anchorEl.current} placement="top-end" className={classNames(
      "z-login-dialog! rounded-none max-lg:hidden [&_.MuiPaper-elevation2]:shadow-none",
      // The popper has its own translation applied, which
      // means we can't apply the animation to it. Remove the box
      // shadow so it isn't visible during the animation.
      "shadow-none",
    )}>
      <Paper>
        <div className={classNames(
          "max-w-[380px] pt-[11px] pr-4 pb-7 pl-5 shadow-ea-card",
          isClosing ? "animate-[sharePopupOut_300ms_ease-out]" : "animate-[sharePopupIn_300ms_ease-out]",
        )}>
          <div className="h-[9px] text-right">
            <Button className="min-h-fit min-w-fit p-0" onClick={onClickClose}>
              <ForumIcon icon="Close" className="text-grey-600 [--icon-size:22px]" />
            </Button>
          </div>
          <div className="mx-auto mb-[22px] flex w-fit items-center">
            <ForumIcon icon="CheckCircle" className={classNames(
              "mr-2.5 [--icon-size:22px]",
              safeForDarkMode("text-[#5ece79]"),
            )} />
            <Typography variant="title" className="mb-0 text-[22px] font-semibold text-grey-1000">
              Post published
            </Typography>
          </div>
          <div className="mx-0 mt-0 mb-3 text-[14px] font-bold text-grey-600 uppercase">Share post</div>
          <div className="flex border border-grey-200 p-3">
            <img className="mr-3 size-[78px] rounded-sm object-cover" src={post.socialPreviewData.imageUrl || siteImageSetting.get(forumType)} />
            <div className="flex h-[78px] w-[220px] flex-col">
              <div className="mb-1.5 min-h-[18px] truncate text-[14px] font-bold">{post.title}</div>
              <div className="mb-1.5 line-clamp-2 text-[12px] font-medium text-grey-600">{getPostDescription(post, forumType)}</div>
              <div className="mt-auto text-[12px] font-medium text-grey-600">{urlHostname}</div>
            </div>
          </div>
          <div className="flex justify-between">
            {shareButtons.map((button, index) => (
              <ShareButton key={`shareButton_${index}`} {...button} />
            ))}
          </div>
        </div>
      </Paper>
    </LWPopper>
  );
};

export default SharePostPopup;
