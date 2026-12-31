"use client";
import { useForumType } from '@/components/hooks/useForumType';


import React, { useState } from "react";
import Button from "@/lib/vendor/@material-ui/core/src/Button";
import { useCurrentUser } from "../common/withUser";
import { forumHeaderTitleSetting } from '@/lib/instanceSettings';
import { useMutation } from "@apollo/client/react";
import { gql } from "@/lib/generated/gql-codegen";
import { useLocation } from "@/lib/routeUtil";
import LoginForm from "./LoginForm";
import Loading from "../vulcan-core/Loading";
import { Typography } from "../common/Typography";

const CrosspostLoginPage = () => {
  const { forumType } = useForumType();
  const [connectCrossposter, loading] = useMutation(gql(`
    mutation connectCrossposter($token: String) {
      connectCrossposter(token: $token)
    }
  `), {errorPolicy: "all"});
  const [error, setError] = useState<string | null>(null);
  const currentUser = useCurrentUser();
  const {query: {token}} = useLocation();

  const onConfirm = async () => {
    if (!currentUser) {
      throw new Error("Can't connect crosspost account whilst logged out");
    }
    const result = await connectCrossposter({
      variables: {token},
    });
    if (result?.data?.connectCrossposter === "success") {
      setError(null);
      window.close();
    } else if (result?.error) {
      setError(result.error.message);
    } else {
      setError("Failed to connect accounts");
    }
  }
  return (
    <div className="flex flex-col items-center">
      <div className="mt-[1.5em] flex flex-row items-center">
        <Typography variant="title" className="mb-0 text-[20px]">
          {forumHeaderTitleSetting.get(forumType)}
        </Typography>
      </div>
      {error && <div className="mt-4 text-error-main">Error: {error}</div>}
      {currentUser
        ? (
          <>
            <Typography variant="body2">
              Logged in as {currentUser.displayName}
            </Typography>
            <div className="mt-[1.5em]">
              {loading?.loading || (loading?.called && !loading?.error)
                ? (
                  <Loading />
                )
                : (
                  <Button onClick={onConfirm}>
                    Click to connect your account for crossposting
                  </Button>
                )
              }
            </div>
          </>
        )
        : (
          <LoginForm />
        )
      }
    </div>
  );
}

export default CrosspostLoginPage;


