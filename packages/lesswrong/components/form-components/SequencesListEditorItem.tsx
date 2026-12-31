import React from 'react';
import DragIcon from '@/lib/vendor/@material-ui/icons/src/DragHandle';
import RemoveIcon from '@/lib/vendor/@material-ui/icons/src/Close';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import Loading from "../vulcan-core/Loading";

const SequencesPageFragmentQuery = gql(`
  query SequencesListEditorItem($documentId: String) {
    sequence(input: { selector: { documentId: $documentId } }) {
      result {
        ...SequencesPageFragment
      }
    }
  }
`);

const SequencesListEditorItem = ({documentId, removeItem}: {
  documentId: string;
  removeItem: (itemId: string) => void;
}) => {
  const { loading, data } = useQuery(SequencesPageFragmentQuery, {
    variables: { documentId: documentId },
  });
  const document = data?.sequence?.result;
  
  if (document && !loading) {
    return <div>
      <DragIcon className="pointer-events-none absolute inset-y-0 m-auto block! cursor-pointer text-grey-alpha/50"/>
      <div className="group/box ml-[30px] block">
        <div className="mr-2.5 inline text-[20px] leading-[1.25] type-small-caps">
          {document.title || "Undefined Title"}
        </div>
        <div className="inline-block text-dim [&_div]:mr-[5px] [&_div]:inline-block">
          <div className="sequences-list-edit-item-author">
            {(document.user && document.user.displayName) || "Undefined Author"}
          </div>
          <div className="absolute right-0 cursor-pointer opacity-0 group-hover/box:opacity-100">
            <RemoveIcon className="text-grey-alpha/30!" onClick={() => removeItem(documentId)} />
          </div>
        </div>
      </div>
    </div>
  } else {
    return <Loading />
  }
};

export default SequencesListEditorItem;


