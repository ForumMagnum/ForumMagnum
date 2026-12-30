import React from 'react';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import Loading from "../vulcan-core/Loading";

const TagRelFragmentQuery = gql(`
  query TagRelNotificationItem($documentId: String) {
    tagRel(input: { selector: { documentId: $documentId } }) {
      result {
        ...TagRelFragment
      }
    }
  }
`);

export const TagRelNotificationItem = ({tagRelId}: {
  tagRelId: string
}) => {
  const { loading, data } = useQuery(TagRelFragmentQuery, {
    variables: { documentId: tagRelId },
  });
  const tagRel = data?.tagRel?.result;

  if (loading) return <Loading/>
  if (!tagRel) {return null;}

  return <div>
    <div className="text-[0.9rem] text-dim45">New post tagged <em>{tagRel.tag?.name}</em>:</div>
    <div className="truncate">{tagRel.post?.title}</div>
  </div>;
}

export default TagRelNotificationItem


