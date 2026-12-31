import React from "react";
import { AnalyticsContext } from "../../lib/analyticsEvents";
import LoadMore from "../common/LoadMore";
import LWPopularComment from "./LWPopularComment";
import { useQueryWithLoadMore } from "../hooks/useQueryWithLoadMore";
import { gql } from "@/lib/generated/gql-codegen";

const PopularCommentsList = () => {
  const initialLimit = 3;
  const { data, loadMoreProps } = useQueryWithLoadMore(gql(`
    query PopularComments($limit: Int) {
      PopularComments(limit: $limit) {
        results {
          ...CommentsListWithParentMetadata
        }
      }
    }
  `), {
    variables: { limit: initialLimit },
    fetchPolicy: "cache-and-network",
    nextFetchPolicy: "cache-first",
    itemsPerPage: 5,
  });

  const results = data?.PopularComments?.results;

  return (
    <AnalyticsContext pageSectionContext="popularCommentsList">
      <div className="flex flex-col gap-1 text-[1.16rem] font-medium text-grey-1000">
        {results?.map((comment) =>
          <LWPopularComment
            key={comment._id}
            comment={comment}
          />
        )}
        <LoadMore {...loadMoreProps} />
      </div>
    </AnalyticsContext>
  );
}

export default PopularCommentsList;


