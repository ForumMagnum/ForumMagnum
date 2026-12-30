import React, { ReactNode } from "react";
import { useQuery } from "@/lib/crud/useQuery";
import Loading from "../vulcan-core/Loading";
import NotifyMeButton from "../notifications/NotifyMeButton";
import { SubscriptionType } from "@/lib/collections/subscriptions/helpers";
import { TypedDocumentNode } from '@graphql-typed-document-node/core';

export default function SubscribedItem<TQuery, TExtractResult>({
  query,
  subscription,
  renderDocument,
  extractDocument,
  readOnly,
}: {
  query: TypedDocumentNode<TQuery, { documentId: string }>,
  subscription: SubscriptionState,
  renderDocument: (document: NonNullable<TExtractResult>) => ReactNode,
  extractDocument: (data: TQuery) => TExtractResult,
  readOnly: boolean,
}) {
  const { data: fetchedResult, loading } = useQuery(query, {
    variables: {
      documentId: subscription.documentId ?? "",
    },
    skip: !subscription.documentId,
  });

  const document = fetchedResult ? extractDocument(fetchedResult) : null;

  if (loading) {
    return <Loading/>;
  }

  if (!document) {
    return null;
  }

  return (
    <div className="-ml-2 flex items-center rounded-[4px] px-2 py-1.5 text-[14px] text-grey-800 hover:bg-grey-alpha/4">
      {!readOnly && <NotifyMeButton
        document={document}
        subscriptionType={(subscription.type ?? undefined) as SubscriptionType | undefined}
        subscribeMessage="Resubscribe"
        unsubscribeMessage="Unsubscribe"
        className="min-w-[83px] text-[12px] opacity-60"
        optimisticIsSubscribed={subscription.state === "subscribed"}
      />}
      <div className="ml-2 min-w-0 truncate font-medium">
        {renderDocument(document)}
      </div>
    </div>
  );
}
