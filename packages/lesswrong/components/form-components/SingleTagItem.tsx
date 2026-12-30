import React from 'react';
import classNames from 'classnames';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import Loading from "../vulcan-core/Loading";
import ForumIcon from "../common/ForumIcon";

export const TagBasicInfoQuery = gql(`
  query SingleTagItem($documentId: String) {
    tag(input: { selector: { documentId: $documentId } }) {
      result {
        ...TagBasicInfo
      }
    }
  }
`);

const SingleTagItem = ({documentId, onDelete, className}: {
  documentId: string,
  onDelete: (id: string) => void,
  className?: string,
}) => {
  const { loading, data } = useQuery(TagBasicInfoQuery, {
    variables: { documentId: documentId },
  });
  const document = data?.tag?.result;

  if (loading) {
    return <Loading />
  }

  if (document) {
    return <div className={classNames(
      "inline-flex cursor-default items-baseline gap-x-1 rounded-sm border border-grey-200 bg-grey-200 px-1.5 py-[5px] font-normal text-slightly-intense2 type-content-numerals",
      className,
    )}>
      {document.name}
      <button className="relative min-w-[15px] bg-transparent text-inherit hover:opacity-50 [&_svg]:absolute [&_svg]:-top-2.5 [&_svg]:left-0.5 [&_svg]:size-[13px]" onClick={() => onDelete(document._id)}>
        <ForumIcon icon="Close" />
      </button>
    </div>
  }

  return null
};

export default SingleTagItem;
