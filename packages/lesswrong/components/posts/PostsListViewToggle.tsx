import React, { useCallback, useEffect, useState } from "react";
import { isPostsListViewType, usePostsListView } from "../hooks/usePostsListView";
import { useTracking } from "../../lib/analyticsEvents";
import { useCookiesWithConsent } from "../hooks/useCookiesWithConsent";
import { NEW_POSTS_LIST_VIEW_TOGGLE_COOKIE } from "../../lib/cookies/cookies";
import moment from "moment";
import ForumDropdown from "../common/ForumDropdown";
import { useCurrentTime } from "@/lib/utils/timeUtil";

const options = {
  card: {label: "Card view", icon: "CardView"},
  list: {label: "List view", icon: "ListView"},
} as const;

type ViewToggleCookieData = {
  viewCount: number,
  firstViewedAt: Date,
}

const getCookieData = (data: unknown): ViewToggleCookieData => {
  try {
    if (
      !data || typeof data !== "object" ||
      !("viewCount" in data) || typeof data.viewCount !== "number" ||
      !("firstViewedAt" in data) || typeof data.firstViewedAt !== "string"
    ) {
      throw new Error("Invalid data");
    }
    return {
      viewCount: data.viewCount,
      firstViewedAt: new Date(data.firstViewedAt),
    };
  } catch (e) {
    return {
      viewCount: 0,
      firstViewedAt: new Date(),
    };
  }
}

const PostsListViewToggle = () => {
  const {captureEvent} = useTracking();

  /*
   * Hide the NEW flag when any of the following is true:
   *   - The user clicks the toggle
   *   - The user sees it three times without clicking
   *   - One month passes from when the user first saw it
   */
  const [cookies, setCookie] = useCookiesWithConsent([
    NEW_POSTS_LIST_VIEW_TOGGLE_COOKIE,
  ]);
  const [data, setData] = useState(
    () => getCookieData(cookies[NEW_POSTS_LIST_VIEW_TOGGLE_COOKIE]),
  );

  const updateData = useCallback((newData: ViewToggleCookieData) => {
    setCookie(NEW_POSTS_LIST_VIEW_TOGGLE_COOKIE, JSON.stringify(newData), {
      path: "/",
    });
    setData(newData);
  }, [setCookie]);

  const onClick = useCallback(() => {
    updateData({...data, viewCount: 5});
  }, [data, updateData]);

  useEffect(() => {
    updateData({...data, viewCount: data.viewCount + 1});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const now = useCurrentTime();
  const showFlag = data.viewCount < 4 &&
    moment(data.firstViewedAt).add(1, "month").isAfter(moment()) &&
    now < new Date("2024-05-31");

  const {getView, setView} = usePostsListView();
  const view = getView();

  const onSelect = useCallback((value: string) => {
    if (isPostsListViewType(value)) {
      setView(value);
      captureEvent("postsListViewToggle", {value});
    }
  }, [setView, captureEvent]);
  return (
    <div className="relative" onClick={onClick}>
      <ForumDropdown
        value={view}
        options={options}
        onSelect={onSelect}
        paddingSize={24}
        useIconLabel
        className="relative"
      />
      {showFlag &&
        <div className="absolute top-2 -right-[34px] h-[18px] w-[34px] rounded-sm bg-primary-main px-1 py-0.5 font-sans text-[11px] font-semibold text-always-white max-md:hidden">
          <div className="absolute top-1.5 -left-[3px] size-1.5 transform-[scaleY(70%)_rotate(45deg)] bg-primary-main" />
          NEW
        </div>
      }
    </div>
  );
}

export default PostsListViewToggle;


