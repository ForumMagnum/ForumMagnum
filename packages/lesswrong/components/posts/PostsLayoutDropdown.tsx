import React, { useCallback, useMemo } from 'react';
import { defaultPostsLayout, PostsLayout, SettingsOption } from '../../lib/collections/posts/dropdownOptions';
import { useCurrentUser } from '../common/withUser';
import { useUpdateCurrentUser } from '../hooks/useUpdateCurrentUser';
import classNames from 'classnames';
import ForumIcon from "../common/ForumIcon";
import ForumDropdown from "../common/ForumDropdown";

const OPTION_ICON_INLINE_CLASSES = "-top-px mr-1.5 ml-0.5 [--icon-size:16px]";

const PostsLayoutDropdown = ({value=defaultPostsLayout, queryParam="layout"}: {
  value?: PostsLayout
  queryParam?: string,
}) => {
  const currentUser = useCurrentUser();
  const updateCurrentUser = useUpdateCurrentUser();
  
  const POSTS_LAYOUT_OPTIONS: Record<PostsLayout, SettingsOption> = useMemo(() => ({
    card: {
      label: (
        <>
          <ForumIcon className={classNames(OPTION_ICON_INLINE_CLASSES, "relative align-middle")} icon="Card" />
          <span>Card view</span>
        </>
      ),
      shortLabel: <ForumIcon className="relative align-middle [--icon-size:18px]" icon="Card" />,
    },
    list: {
      label: (
        <>
          <ForumIcon className={classNames(OPTION_ICON_INLINE_CLASSES, "relative align-middle")} icon="List" />
          <span>List view</span>
        </>
      ),
      shortLabel: <ForumIcon className="relative align-middle [--icon-size:18px]" icon="List" />,
    },
  }), []);

  const onSelect = useCallback((value: PostsLayout) => {
    if (!currentUser) return;

    // Persist the setting for next time they visit
    void updateCurrentUser({
      subforumPreferredLayout: value,
    });
  }, [currentUser, updateCurrentUser]);

  return <ForumDropdown value={value} options={POSTS_LAYOUT_OPTIONS} queryParam={queryParam} onSelect={onSelect} />;
}

export default PostsLayoutDropdown;


