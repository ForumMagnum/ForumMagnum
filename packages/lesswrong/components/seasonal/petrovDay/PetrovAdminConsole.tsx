import React from 'react';
import { useTracking } from '@/lib/analyticsEvents';
import PetrovWorldmapWrapper from "./PetrovWorldmapWrapper";
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";

const PetrovDayActionInfoMultiQuery = gql(`
  query multiPetrovDayActionPetrovAdminConsoleQuery($selector: PetrovDayActionSelector, $limit: Int, $enableTotal: Boolean) {
    petrovDayActions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...PetrovDayActionInfo
      }
      totalCount
    }
  }
`);

export const PetrovAdminConsole = ({currentUser}: {
  currentUser: UsersCurrent
}) => {
  const { captureEvent } = useTracking(); //it is virtuous to add analytics tracking to new components
  const { data, refetch: refetchPetrovDayActions } = useQuery(PetrovDayActionInfoMultiQuery, {
    variables: {
      selector: { adminConsole: {} },
      limit: 200,
      enableTotal: false,
    },
    skip: !currentUser,
    notifyOnNetworkStatusChange: true,
  });

  const petrovDayActions = data?.petrovDayActions?.results ?? [];

  return <PetrovWorldmapWrapper>
    <div className="max-h-[350px] w-[350px] overflow-y-scroll text-center">
      <h1>Petrov Admin Console</h1>
        {petrovDayActions.map((action) => (
          <div className="mb-3 flex items-center justify-center font-[family-name:monospace] text-[0.9rem] [&_h3]:mr-3 [&_h3]:text-[1rem] [&_h3]:font-bold" key={action._id}>
            <h3>{action.actionType}</h3>
            <div>{new Date(action.createdAt).toLocaleTimeString()} {action.userId}
              <div>{JSON.stringify(action.data, null, 2)}</div>
            </div>
          </div>
        ))}
    </div>
      {/* <WrappedSmartForm
        collectionName="PetrovDayActions"
        mutationFragmentName={'PetrovDayActionInfo'}
      /> */}
  </PetrovWorldmapWrapper>
}

export default PetrovAdminConsole;


