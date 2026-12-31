import React from 'react';
import classNames from 'classnames';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import Loading from "../vulcan-core/Loading";
import ForumIcon from "../common/ForumIcon";
import { SELECTED_TAG_CHIP_CLASSES } from '@/components/tagging/tagChipStyles';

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
    return <div className={classNames(SELECTED_TAG_CHIP_CLASSES, className)}>
      {document.name}
      <button className="relative min-w-[15px] bg-transparent text-inherit hover:opacity-50 [&_svg]:absolute [&_svg]:-top-2.5 [&_svg]:left-0.5 [&_svg]:size-[13px]" onClick={() => onDelete(document._id)}>
        <ForumIcon icon="Close" />
      </button>
    </div>
  }

  return null
};

export default SingleTagItem;
