import { useCallback } from 'react';
import { lowPriorityContext } from '@/lib/apollo/batchContexts';
import { useMutationNoCache } from '../crud/useMutationNoCache';
import { gql } from "@/lib/generated/gql-codegen";
import { backgroundTask } from '@/server/utils/backgroundTask';

const newEventFragmentMutation = gql(`
  mutation createLWEventwithNewEvents($data: CreateLWEventDataInput!) {
    createLWEvent(data: $data) {
      data {
        ...newEventFragment
      }
    }
  }
`);

const newEventContext = { ...lowPriorityContext, useBeaconWhenPageHides: true };

export const useNewEvents = () => {
  const [createLWEvent] = useMutationNoCache(newEventFragmentMutation);
  
  const recordEvent = useCallback((name: string, properties: any) => {
    const { documentId, important, intercom, ...rest} = properties;
    const event = {
      name,
      documentId,
      important,
      properties: {
        startTime: new Date(),
        ...rest,
      },
      intercom,
    };
    
    backgroundTask(createLWEvent({ variables: { data: event }, context: newEventContext }));
  }, [createLWEvent]);
  
  return {recordEvent};
}
