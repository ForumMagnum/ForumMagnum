import React from 'react';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import { Chip } from '@/components/widgets/Chip';
import Loading from "../vulcan-core/Loading";

export const UsersProfileQuery = gql(`
  query SingleUsersItem($documentId: String) {
    user(input: { selector: { documentId: $documentId } }) {
      result {
        ...UsersProfile
      }
    }
  }
`);

const SingleUsersItem = ({userId, removeItem}: {
  userId: string,
  removeItem: (id: string) => void,
}) => {
  const { loading, data } = useQuery(UsersProfileQuery, {
    variables: { documentId: userId },
  });
  const document = data?.user?.result;

  if (document && !loading) {
    return <span className="search-results-users-item users-item">
      <Chip
        onDelete={() => removeItem(document._id)}
        className="SingleUsersItem-chip mx-1 mb-1 h-auto max-w-full bg-grey-alpha/5! [&_.Chip-label]:py-[3px] [&_.Chip-label]:wrap-anywhere [&_.Chip-label]:whitespace-normal"
        label={document.displayName}
      />
    </span>
  } else {
    return <Loading />
  }
};

export default SingleUsersItem;


