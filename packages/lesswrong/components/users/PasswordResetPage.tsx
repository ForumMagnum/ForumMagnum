"use client";
import React, { useState} from 'react';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import type { UseEmailTokenResult } from '@/server/emails/emailTokens';
import { emailTokenResultComponents } from './emailTokens';
import SingleColumnSection from "../common/SingleColumnSection";
import { useMutation } from "@apollo/client/react";
import { gql } from '@/lib/generated/gql-codegen';

const PasswordResetPage = ({token}: {token: string}) => {
  const [emailTokenMutation] = useMutation(gql(`
    mutation usePasswordResetEmailToken($token: String, $args: JSON) {
      useEmailToken(token: $token, args: $args)
    }
  `));
  const [useTokenResult, setUseTokenResult] = useState<UseEmailTokenResult | null>(null)
  const [ password, setPassword ] = useState("")
  const submitFunction = async () => {
    const result = await emailTokenMutation({ variables: { token, args: { password }}})
    setUseTokenResult(result?.data?.useEmailToken)
  }
  const ResultComponent = useTokenResult?.componentName && emailTokenResultComponents[useTokenResult.componentName];
  
  return <SingleColumnSection className="type-comment">
    {!useTokenResult && <> 
      <input value={password} type="password" name="password" placeholder="new password" className="mb-2 block w-full bg-panel-darken03 p-2 text-[1.2rem]! text-inherit [font:inherit]" onChange={event => setPassword(event.target.value)}/>
      <Button onClick={submitFunction} className="mt-4 block h-8 w-full cursor-pointer text-[1rem]! text-inherit uppercase [font:inherit]">Set New Password</Button>
    </>}
    {useTokenResult && ResultComponent && <ResultComponent {...useTokenResult.props}/>}
  </SingleColumnSection>
}

export default PasswordResetPage;


