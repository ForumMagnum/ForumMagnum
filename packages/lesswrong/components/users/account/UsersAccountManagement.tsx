import React from 'react';
import { userCanEditUser } from '@/lib/collections/users/helpers';
import { useCurrentUser } from '@/components/common/withUser';
import ErrorAccessDenied from "../../common/ErrorAccessDenied";
import DummyFormGroup from "../../form-components/DummyFormGroup";
import Loading from "../../vulcan-core/Loading";
import DeactivateAccountSection from "./DeactivateAccountSection";
import DeleteAccountSection from "./DeleteAccountSection";
import { gql } from '@/lib/generated/gql-codegen';
import { useQuery } from "@/lib/crud/useQuery";

const GetUserBySlugQuery = gql(`
  query UsersAccountManagementGetUserBySlug($slug: String!) {
    GetUserBySlug(slug: $slug) {
      ...UsersEdit
    }
  }
`);

const UsersAccountManagement = ({terms: { slug }}: {
  terms: {slug: string},
}) => {
  const currentUser = useCurrentUser();

  const { data } = useQuery(GetUserBySlugQuery, { variables: { slug } });
  const user = data?.GetUserBySlug;

  if (!user) {
    return <Loading />
  }

  if(!userCanEditUser(currentUser, user)) {
    return <ErrorAccessDenied />;
  }

  return (
    <DummyFormGroup label={"Deactivate account"} startCollapsed={true}>
      <div className="flex flex-col gap-4 px-0 py-2">
        <DeactivateAccountSection user={user} />
        <DeleteAccountSection user={user} />
      </div>
    </DummyFormGroup>
  );
};

export default UsersAccountManagement;


