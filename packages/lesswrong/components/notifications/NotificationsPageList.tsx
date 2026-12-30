import React, { useState } from 'react';
import NotificationsPageItem from "./NotificationsPageItem";
import Loading from "../vulcan-core/Loading";
import { useQueryWithLoadMore } from "@/components/hooks/useQueryWithLoadMore";
import { NotificationsListMultiQuery } from './NotificationsListMultiQuery';
import { useCurrentUser } from '../common/withUser';

const NotificationsPageList = ({terms}: {
  terms: NotificationsViewTerms,
}) => {
  const currentUser = useCurrentUser();
  const { view, limit, ...selectorTerms } = terms;
  const { data, loading, loadMoreProps } = useQueryWithLoadMore(NotificationsListMultiQuery, {
    variables: {
      selector: { [view]: selectorTerms },
      limit: 20,
      enableTotal: false,
    },
    itemsPerPage: 10,
  });

  const results = data?.notifications?.results;
  const { loadMore } = loadMoreProps;

  const [lastNotificationsCheck] = useState(
    ((currentUser?.lastNotificationsCheck) || ""),
  );

  if (results?.length) {
    return (
      <ul className="m-0 list-none p-0">
        {results.map(notification =>
          <NotificationsPageItem
            notification={notification}
            lastNotificationsCheck={lastNotificationsCheck}
            key={notification._id}
          />
        )}
        {results.length >= 20 &&
          <li
            className="flex cursor-pointer justify-center border-t border-grey-alpha/10 px-4 py-3 hover:bg-grey-alpha/5"
            onClick={() => loadMore()}
          >
            <span className="type-body2 text-[13px] font-medium text-primary-main">
              Load more
            </span>
          </li>}
      </ul>
    );
  } else if (loading) {
    return (
      <div className="flex justify-center px-4 py-8">
        <Loading/>
      </div>
    );
  } else {
    const modifier =
        (terms.type === undefined) ? (<></>)
      : (terms.type === 'newPost') ? (<b>post</b>)
      : (terms.type === 'newComment') ? (<b>comment</b>)
      : (terms.type === 'newMessage') ? (<b>message</b>)
      : "of these";
    return <div className="px-4 py-8 text-center type-body2 text-[14px] text-dim55">No {modifier} notifications yet</div>;
  }
};

export default NotificationsPageList;
