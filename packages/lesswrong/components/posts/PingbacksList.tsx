import React from 'react';
import { useOnMountTracking } from "../../lib/analyticsEvents";
import Pingback from "./Pingback";
import LWTooltip from "../common/LWTooltip";
import LoadMore from "../common/LoadMore";
import Loading from "../vulcan-core/Loading";
import { useQueryWithLoadMore } from "@/components/hooks/useQueryWithLoadMore";
import { PostPingbacksQuery } from "./queries";

const PingbacksList = ({postId, limit=5}: {
  postId: string,
  limit?: number
}) => {
  const { data, loading, loadMoreProps } = useQueryWithLoadMore(PostPingbacksQuery, {
    variables: {
      selector: { pingbackPosts: { postId: postId } },
      limit,
      enableTotal: true,
    },
  });

  const results = data?.posts?.results;

  const pingbackIds = (results||[]).map((pingback) => pingback._id)
  useOnMountTracking({
    eventType: "pingbacksList",
    eventProps: {pingbackIds},
    captureOnMount: (eventProps: { pingbackIds: string[] }) => eventProps.pingbackIds.length > 0,
    skip: !pingbackIds.length||loading
  })
  if (results) {
    if (results.length > 0) {
      return <div className="mt-4 mb-8">
        <div className="-mb-1 inline-block leading-[1rem]">
          <LWTooltip title="Posts that linked to this post" placement="right">
            <span>Mentioned in</span>
          </LWTooltip>
        </div>
        <div className="mt-2">
          {results.map((post) =>
            <div key={post._id} >
              <Pingback post={post}/>
            </div>
          )}
        </div>
        {loading ? <Loading /> : <LoadMore className="-mb-1 inline-block leading-[1rem] text-lw-tertiary-main!" {...loadMoreProps}/>}
      </div>
    }
  }

  return null;
}

export default PingbacksList


