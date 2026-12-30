"use client";

import React, { useState } from 'react';
import { Table } from '@/components/widgets/Table';
import { TableRow } from '@/components/widgets/TableRow';
import { TableCell } from '@/components/widgets/TableCell';
import { useCurrentUser } from '../common/withUser';
import { getUserEmail, userGetProfileUrl } from "../../lib/collections/users/helpers";
import Input from '@/lib/vendor/@material-ui/core/src/Input';
import { Link } from '../../lib/reactRouterWrapper';
import SingleColumnSection from "../common/SingleColumnSection";
import SectionTitle from "../common/SectionTitle";
import Loading from "../vulcan-core/Loading";
import LoadMore from "../common/LoadMore";
import UserTooltip from "../users/UserTooltip";
import ErrorAccessDenied from "../common/ErrorAccessDenied";
import ForumIcon from "../common/ForumIcon";
import { useQueryWithLoadMore } from "@/components/hooks/useQueryWithLoadMore";
import { gql } from "@/lib/generated/gql-codegen";

const UsersProfileMultiQuery = gql(`
  query multiUserAdminPaymentsPageQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {
    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...UsersProfile
      }
      totalCount
    }
  }
`);

export const AdminPaymentsPage = () => {
  const { data, loading, loadMoreProps } = useQueryWithLoadMore(UsersProfileMultiQuery, {
    variables: {
      selector: { usersWithPaymentInfo: {} },
      limit: 500,
      enableTotal: true,
    },
    fetchPolicy: 'cache-and-network',
  });

  const results = data?.users?.results;

  const [search, setSearch] = useState<string>("")
  const filteredResults = results?.filter(user => {
    const searchLower = search.toLowerCase()
    const { displayName, previousDisplayName, username, slug, paymentEmail, paymentInfo } = user
    const email = getUserEmail(user)

    return displayName.toLowerCase().includes(searchLower) || 
      username?.toLowerCase().includes(searchLower) || 
      previousDisplayName?.toLowerCase().includes(searchLower) ||
      slug.toLowerCase().includes(searchLower) ||
      paymentEmail?.toLowerCase().includes(searchLower) ||
      paymentInfo?.toLowerCase().includes(searchLower) ||
      email?.toLowerCase().includes(searchLower)
  })

  const currentUser = useCurrentUser()
  if (!currentUser?.isAdmin) return <ErrorAccessDenied />

  return <div>
    <SingleColumnSection>
      <SectionTitle title="Payment Admin"/>
      <div>
        <Input 
          className="my-4 rounded-sm border border-grey-alpha/10 px-4 py-2 type-body1!"
          onChange={e => setSearch(e.target.value)} 
          placeholder="Search..."
          disableUnderline
        />
      </div>
      <Link to={"/payments/account"} className="mb-6 block type-body2">
        My Account Payments
      </Link>
      {loading && <Loading/>}
      <Table>
        <TableRow>
          <TableCell className="w-[30px]"></TableCell>
          <TableCell className="w-[30px]"></TableCell>
          <TableCell><b>Name</b></TableCell>
          <TableCell><b>Email</b></TableCell>
          <TableCell><b>Payment Info</b></TableCell>
        </TableRow>
        {filteredResults?.map((user, i) => {
          return <TableRow key={user._id}>
            <TableCell className="w-[30px]">{i+1}</TableCell>
            <TableCell className="w-[30px]">
              <UserTooltip user={user}>
                <Link to={userGetProfileUrl(user)}>
                  <ForumIcon icon="Link" className="mr-3 w-3.5 cursor-pointer text-grey-500 hover:opacity-50"/>
                </Link>
              </UserTooltip>
            </TableCell>
            <TableCell>
              {user.fullName ?? user.displayName}
            </TableCell>
            <TableCell>{user.paymentEmail ?? getUserEmail(user)}</TableCell>
            <TableCell>{user.paymentInfo ?? user.paymentEmail}</TableCell>
          </TableRow>
        })}
      </Table>
      <LoadMore {...loadMoreProps}/>
    </SingleColumnSection>
  </div>;
}

export default AdminPaymentsPage


