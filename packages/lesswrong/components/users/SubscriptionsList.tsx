import React, { ReactNode, useEffect } from "react";
import SubscribedItem from "./SubscribedItem";
import Loading from "../vulcan-core/Loading";
import LoadMore from "../common/LoadMore";
import { TypedDocumentNode } from '@graphql-typed-document-node/core';
import { useQueryWithLoadMore } from "@/components/hooks/useQueryWithLoadMore";
import { gql } from "@/lib/generated/gql-codegen";

const SubscriptionStateMultiQuery = gql(`
  query multiSubscriptionSubscriptionsListQuery($selector: SubscriptionSelector, $limit: Int, $enableTotal: Boolean) {
    subscriptions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...SubscriptionState
      }
      totalCount
    }
  }
`);

export default function SubscriptionsList<TQuery, TExtractResult>({
  userId,
  collectionName,
  subscriptionType,
  query,
  extractDocument,
  renderDocument,
  title,
  subscriptionTypeDescription,
  readOnly,
  onLoaded,
}: {
  userId: string,
  collectionName: CollectionNameString,
  subscriptionType: string,
  query: TypedDocumentNode<TQuery, { documentId: string }>,
  extractDocument: (data: TQuery) => TExtractResult,
  renderDocument: (document: NonNullable<TExtractResult>) => ReactNode,
  title: React.ReactNode,
  subscriptionTypeDescription?: ReactNode,
  readOnly: boolean,
  onLoaded: (subscriptionType: string, hasItems: boolean) => void,
}) {
  const { data, loading, loadMoreProps } = useQueryWithLoadMore(SubscriptionStateMultiQuery, {
    variables: {
      selector: { subscriptionsOfType: { userId, collectionName, subscriptionType } },
      limit: 20,
      enableTotal: true,
    },
    itemsPerPage: 100,
  });

  const results = data?.subscriptions?.results;
  const hasResults = !!results && results.length > 0;

  useEffect(() => {
    if (!loading) {
      onLoaded(subscriptionType, hasResults);
    }
  }, [loading, hasResults, onLoaded, subscriptionType]);

  if (loading && !results) return <Loading />;
  if (!hasResults) return null;

  return (
    <div className="mb-6">
      <div className="mb-2">
        <h3 className="m-0 text-[14px] font-semibold text-grey-800">{title}</h3>
        {subscriptionTypeDescription && (
          <div className="mt-0.5 text-[12px] text-grey-500">
            {subscriptionTypeDescription}
          </div>
        )}
      </div>
      <div className="flex flex-col gap-0.5">
        {results.map(result =>
          <SubscribedItem
            key={result._id}
            query={query}
            extractDocument={extractDocument}
            subscription={result}
            renderDocument={renderDocument}
            readOnly={readOnly}
          />
        )}
      </div>
      {!loadMoreProps.hidden && <LoadMore {...loadMoreProps} />}
    </div>
  );
}
