import React from 'react';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import CalendarDate from "../../common/CalendarDate";

const DeletedCommentsMetaDataQuery = gql(`
  query CommentDeletedMetadata($documentId: String) {
    comment(input: { selector: { documentId: $documentId } }) {
      result {
        ...DeletedCommentsMetaData
      }
    }
  }
`);

const CommentDeletedMetadata = ({documentId}: {
  documentId: string,
}) => {
  const { data } = useQuery(DeletedCommentsMetaDataQuery, {
    variables: { documentId: documentId },
  });
  const document = data?.comment?.result;
  if (document && document.deleted) {
    const deletedByUsername = document.deletedByUser && document.deletedByUser.displayName;
    return (
      <div className="opacity-50">
        <div className="ml-[3px] text-[12px] italic">
          {deletedByUsername && <span>Deleted by {deletedByUsername}</span>}, {document.deletedDate && <span>
            <CalendarDate date={document.deletedDate}/>
          </span>} 
        </div>
        {document.deletedReason &&
          <div className="ml-[3px] text-[12px] italic">
            Reason: {document.deletedReason}
          </div>
        }
      </div>
    )
  } else {
    return null
  }
};

export default CommentDeletedMetadata;


