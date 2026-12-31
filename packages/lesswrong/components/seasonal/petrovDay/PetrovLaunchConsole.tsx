import React, { useEffect, useState } from 'react';
import { useTracking } from '@/lib/analyticsEvents';
import classNames from 'classnames';
import TextField from '@/lib/vendor/@material-ui/core/src/TextField';
import type { PetrovDayActionType } from "@/lib/collections/petrovDayActions/constants";
import PetrovWorldmapWrapper from "./PetrovWorldmapWrapper";
import PastWarnings from "./PastWarnings";
import { useMutation } from "@apollo/client/react";
import { useQuery } from "@/lib/crud/useQuery"
import { gql } from "@/lib/generated/gql-codegen";

// allowNonThemeColors

const PetrovDayActionInfoMultiQuery = gql(`
  query multiPetrovDayActionPetrovLaunchConsoleQuery($selector: PetrovDayActionSelector, $limit: Int, $enableTotal: Boolean) {
    petrovDayActions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...PetrovDayActionInfo
      }
      totalCount
    }
  }
`);

const PetrovDayActionInfoMutation = gql(`
  mutation createPetrovDayActionPetrovLaunchConsole($data: CreatePetrovDayActionDataInput!) {
    createPetrovDayAction(data: $data) {
      data {
        ...PetrovDayActionInfo
      }
    }
  }
`);

export const PetrovLaunchConsole = ({side, currentUser}: {
  side: 'east' | 'west',
  currentUser: UsersCurrent
}) => {
  const { captureEvent } = useTracking(); //it is virtuous to add analytics tracking to new components
  const [launched, setLaunched] = useState(false)
  const [openCodes, setOpenCodes] = useState(false)
  const [launchCode, setLaunchCode] = useState('')

  const { data, refetch: refetchPetrovDayActions } = useQuery(PetrovDayActionInfoMultiQuery, {
    variables: {
      selector: { launchDashboard: { side: side } },
      limit: 200,
      enableTotal: false,
    },
    skip: !currentUser,
    notifyOnNetworkStatusChange: true,
  });

  const petrovDayActions = data?.petrovDayActions?.results ?? [];
  const petrovReportActionTypes: PetrovDayActionType[] = side === 'east' ? ['eastPetrovAllClear', 'eastPetrovNukesIncoming'] : ['westPetrovAllClear', 'westPetrovNukesIncoming']
  // const petrovReports = petrovDayActions.filter((action) => petrovReportActionTypes.includes(action.actionType))

  const launchActionType = side === 'east' ? 'nukeTheWest' : 'nukeTheEast'
  const launchAction = petrovDayActions.find((action) => action.actionType === launchActionType) || launched

  const [createPetrovDayAction] = useMutation(PetrovDayActionInfoMutation);

  const handleLaunch = () => {
    if (launchAction || launchCode !== "000000") return
    const attackActionType = side === 'east' ? 'nukeTheWest' : 'nukeTheEast'
    void createPetrovDayAction({
      variables: {
        data: {
          actionType: attackActionType,
        }
      }
    })
    setLaunched(true)
  }

  const launchButtonText = launchAction ? 'LAUNCHED' : 'LAUNCH'

  useEffect(() => {
    const interval = setInterval(() => {
      if (currentUser) {
        void refetchPetrovDayActions();
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [refetchPetrovDayActions, currentUser]);

  const updateLaunchCode = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    if (!launchAction) {
      setLaunchCode(event.target.value)
    }
  }

  return <PetrovWorldmapWrapper>
    <div className="flex h-full flex-col items-center justify-center overflow-y-scroll [&_h3]:mb-5 [&_h3]:text-[1.35rem] [&_h3]:opacity-60">
      <h3>{side === 'east' ? 'East' : 'West'} Wrongia General's Console</h3>
      <TextField
        onChange={updateLaunchCode}
        className="[&_input]:w-[130px] [&_input]:text-center [&_input]:text-[2rem]"
        value={launchCode}
        placeholder={"Enter Code"}
        margin="normal"
        variant="outlined"
      />
      <div className={classNames(
        "my-5 rounded-[50px] border border-grey-900 p-[25px] text-center align-middle text-[1.5rem] text-grey-0",
        !!launchAction ? "cursor-not-allowed bg-[linear-gradient(45deg,#aa8080,#404040)] hover:bg-[linear-gradient(45deg,#998080,#504040)]" : "cursor-pointer bg-[linear-gradient(45deg,#ff0000,#990000)] hover:bg-[linear-gradient(45deg,#cc0000,#770000)]",
        launchCode !== "000000" && "opacity-50",
      )} onClick={handleLaunch}>
        {launchButtonText} 
      </div>
      <PastWarnings petrovDayActions={petrovDayActions} side={side} general/>
    </div>
  </PetrovWorldmapWrapper>
}

export default PetrovLaunchConsole;


