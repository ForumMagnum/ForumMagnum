import React from "react";
import { AnalyticsContext } from "../../lib/analyticsEvents";
import { Link } from "../../lib/reactRouterWrapper";
import ForumIcon, { ForumIconName } from "../common/ForumIcon";
import { useDismissable } from "../hooks/useDismissable";
import { HIDE_NEW_POST_HOW_TO_GUIDE_COOKIE } from "../../lib/cookies/cookies";

type HowToGuide = {
  icon: ForumIconName,
  label: string,
  url: string,
}

const guides: HowToGuide[] = [
  {
    icon: "BookOpen",
    label: "Forum user manual",
    url: "/posts/Y8gkABpa9R6ktkhYt/forum-user-manual",
  },
  {
    icon: "ChatBubbleLeftRight",
    label: "Guide to norms on the Forum",
    url: "/posts/yND9aGJgobm5dEXqF/guide-to-norms-on-the-forum",
  },
];

const NewPostHowToGuides = () => {
  const {dismissed, dismiss} = useDismissable(HIDE_NEW_POST_HOW_TO_GUIDE_COOKIE);
  if (dismissed) {
    return null;
  }
  return (
    <AnalyticsContext pageElementContext="newPostHowToGuides">
      <div className="relative mt-[60px] mr-5 mb-0 -ml-[60px] w-[280px] bg-primary-translucent p-5 font-sans text-primary-alert max-lg:hidden">
        <div className="pb-1.5 text-[16px] font-bold">Useful links</div>
        <div
          className="absolute top-4 right-4 cursor-pointer hover:text-primary-dark [&_svg]:w-[0.8em]"
          onClick={dismiss}
          role="button"
        >
          <ForumIcon icon="Close" />
        </div>
        {guides.map(({icon, label, url}) =>
          <Link to={url} className="mt-3.5 flex items-center gap-3 text-[14px] font-medium hover:underline hover:opacity-100 [&_svg]:text-[1.5em]" key={label}>
            <ForumIcon icon={icon} /> {label}
          </Link>
        )}
      </div>
    </AnalyticsContext>
  );
}

export default NewPostHowToGuides;


