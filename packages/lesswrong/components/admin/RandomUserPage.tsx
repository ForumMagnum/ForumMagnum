"use client";

import React, { useEffect, useState } from 'react';
import { userIsAdminOrMod } from '../../lib/vulcan-users/permissions';
import { useCurrentUser } from '../common/withUser';
import { useLazyQuery } from '@apollo/client/react';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import { gql } from "@/lib/generated/gql-codegen";
import SingleColumnSection from "../common/SingleColumnSection";
import SectionTitle from "../common/SectionTitle";
import { Typography } from "../common/Typography";
import Error404 from "../common/Error404";
import Loading from "../vulcan-core/Loading";

const RandomUserPage = () => {
  const currentUser = useCurrentUser();
  const [newTabKeyHeld, setNewTabKeyHeld] = useState(false);
  const [alreadyRedirected, setAlreadyRedirected] = useState(false);
  const [getRandomUser, {loading, data }] = useLazyQuery(gql(`
    query randomUser($userIsAuthor: String!) {
      GetRandomUser(userIsAuthor: $userIsAuthor) {
        ...UsersMinimumInfo
      }
    }
  `), {
    fetchPolicy: "no-cache",
  });

  // Redirect to the user page
  // useEffect combined with recievedNewResults ensures that we only redirect once
  useEffect(() => {
    if (data?.GetRandomUser && !alreadyRedirected) {
      const user = data?.GetRandomUser
      if (!user) {
        // eslint-disable-next-line no-console
        console.error("No user found");
        return;
      }
      // Redirect to the user page
      const url = `/users/${user.slug}`;
      if (newTabKeyHeld) {
        window.open(url, "_blank")?.focus();
      } else {
        window.location.href = url;
      }
      setNewTabKeyHeld(false);
      setAlreadyRedirected(true);
    }
  }, [data, newTabKeyHeld, alreadyRedirected]);
  if (!userIsAdminOrMod(currentUser)) {
    return <Error404 />
  }

  return <SingleColumnSection className="-mt-[50px] bg-paper px-9 pt-6 pb-[60px]">
    <SectionTitle title="Random active user" noTopMargin />
    <Typography variant="body1" className="mt-1 mb-5">
      Active is defined as reading or writing something in the past month, respectively.
    </Typography>
    <Button
      onClick={(e: React.MouseEvent) => {
        if (e.ctrlKey || e.metaKey) setNewTabKeyHeld(true);
        void getRandomUser({variables: {userIsAuthor: 'optional'}})
      }}
      className="mr-4 bg-grey-60 px-6 py-3"
    >
      Get a random active user
    </Button>
    <Button
      onClick={(e: React.MouseEvent) => {
        if (e.ctrlKey || e.metaKey) setNewTabKeyHeld(true);
        void getRandomUser({variables: {userIsAuthor: 'required'}})
      }}
      className="mr-4 bg-grey-60 px-6 py-3"
    >
      Get a random active writer
    </Button>
    {loading && <Loading />}
  </SingleColumnSection>
}

export default RandomUserPage;


