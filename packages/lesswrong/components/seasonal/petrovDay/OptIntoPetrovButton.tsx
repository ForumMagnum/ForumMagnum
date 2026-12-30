import Button from '@/lib/vendor/@material-ui/core/src/Button';
import TextField from '@/lib/vendor/@material-ui/core/src/TextField';
import React, { useState } from 'react';
import { useCurrentUser } from '../../common/withUser';
import { useUpdateCurrentUser } from '../../hooks/useUpdateCurrentUser';
import LWTooltip from "../../common/LWTooltip";
import LoginPopupButton from "../../users/LoginPopupButton";
import { useMutation } from "@apollo/client/react";
import { useQuery } from '@/lib/crud/useQuery';
import { gql } from "@/lib/generated/gql-codegen";
import { useCurrentTime } from '@/lib/utils/timeUtil';

const PetrovDayActionInfoMultiQuery = gql(`
  query multiPetrovDayActionOptIntoPetrovButtonQuery($selector: PetrovDayActionSelector, $limit: Int, $enableTotal: Boolean) {
    petrovDayActions(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...PetrovDayActionInfo
      }
      totalCount
    }
  }
`);

const PetrovDayActionInfoMutation = gql(`
  mutation createPetrovDayActionOptIntoPetrovButton($data: CreatePetrovDayActionDataInput!) {
    createPetrovDayAction(data: $data) {
      data {
        ...PetrovDayActionInfo
      }
    }
  }
`);

const BUTTON_CLASSES = "group/opt-into-petrov-button-button size-[180px] [&_img]:mt-[15px] [&_img]:ml-[15px] [&_img]:size-[150px]";
const BUTTON_HOVER_CLASSES = "hidden cursor-pointer group-hover/opt-into-petrov-button-button:inline-block";
const BUTTON_DEFAULT_CLASSES = "cursor-pointer group-hover/opt-into-petrov-button-button:hidden";

const OptIntoPetrovButton = () => {
  const currentUser = useCurrentUser()
  const petrovPressedButtonDate = currentUser?.petrovPressedButtonDate
  const [pressed, setPressed] = useState(false) //petrovPressedButtonDate)
  const [confirmationCode, setConfirmationCode] = useState('')
  const [error, setError] = useState('')
  const [displayOptedIn, setDisplayOptedIn] = useState(false)

  const { data, refetch: refetchPetrovDayActions } = useQuery(PetrovDayActionInfoMultiQuery, {
    variables: {
      selector: { getAction: { userId: currentUser?._id, actionType: 'optIn' } },
      limit: 1,
      enableTotal: false,
    },
    skip: !currentUser,
    notifyOnNetworkStatusChange: true,
  });

  const petrovDayActions = data?.petrovDayActions?.results;
  const currentUserOptedIn = !!petrovDayActions?.length

  const optedIn = currentUserOptedIn || displayOptedIn
  const updateCurrentUser = useUpdateCurrentUser();

  const [createPetrovDayAction] = useMutation(PetrovDayActionInfoMutation);
  
  const pressButton = () => {
    setPressed(true)
    void updateCurrentUser({
      petrovPressedButtonDate: new Date()
    });
  }

  const updateConfirmationCode = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setConfirmationCode(event.target.value)
  }

  const updateOptIn = async () => {
    if (!currentUser) {
      setError('You must log in to opt in')
      return
    }
    if (confirmationCode === currentUser.displayName) {
      void createPetrovDayAction({
        variables: {
          data: {
            actionType: 'optIn',
          }
        }
      })
      setDisplayOptedIn(true)
      await refetchPetrovDayActions()
    } else {
      setError('Display name does not match')
    }
  }

  const now = useCurrentTime();
  const buttonPressedInLastWeek = (!!petrovPressedButtonDate && now.getTime() - new Date(petrovPressedButtonDate).getTime() < 7 * 24 * 60 * 60 * 1000)

  const renderButtonAsPressed = buttonPressedInLastWeek || pressed
    
  const beforePressMessage = <div className="text-center text-[2.5rem] text-grey-600">Opt into Petrov Day</div>
  
  const afterPressMessage = <div>
    <p>Type your display name and click "confirm" to register interest in the Petrov Day social deception game.</p>
    <p>A small number of people will be chosen as lead participants, the rest will be citizens.</p>
  </div>

  return <div className="mb-[50px] flex w-full items-center justify-between rounded-full bg-grey-100 px-6 py-4 type-comment shadow-[0_0_10px_var(--lw-color-grey-300)] max-sm:flex-col max-sm:text-balance md:-ml-[25px] md:w-[calc(100%_+_50px)]">
          {currentUser ? 
              <div className={BUTTON_CLASSES}>
                {renderButtonAsPressed ? 
                  <LWTooltip title={<div><div>You have pressed the button.</div><div>You cannot un-press it.</div></div>} placement="right">
                    <img src={"../petrovButtonPressedDark.png"}/> 
                  </LWTooltip>
                  :
                  <LWTooltip title="Are you sure?" placement="right">
                    <div onClick={pressButton}>
                      <img className={BUTTON_DEFAULT_CLASSES} src={"../petrovButtonUnpressedDefault.png"}/>
                      <img className={BUTTON_HOVER_CLASSES} src={"../petrovButtonUnpressedHover.png"}/>
                    </div>
                  </LWTooltip>
                }
              </div>
            :
            <div className={BUTTON_CLASSES}>
              <LoginPopupButton title={"Log in if you'd like to push the button"}>
                <div>
                  <img className={BUTTON_DEFAULT_CLASSES} src={"../petrovButtonUnpressedDefault.png"}/>
                  <img className={BUTTON_HOVER_CLASSES} src={"../petrovButtonUnpressedHover.png"}/>
                </div>
              </LoginPopupButton>
            </div>
          }
          {optedIn ? 
            <div className="mx-auto">
              You have opted into Petrov Day
            </div> 
            : 
            <div className="mx-auto flex flex-col items-center">
              {renderButtonAsPressed && <TextField
                onChange={updateConfirmationCode}
                value={confirmationCode}
                placeholder={`Type your display name`}
                margin="normal"
                variant="outlined"
              />}
              {!renderButtonAsPressed ? beforePressMessage : <div className="my-4 max-w-[300px] text-center text-[1.1rem] leading-[1.1em] text-grey-600">
                {afterPressMessage}
              </div>}
              {error && <div className="mt-4 text-center text-error-main">{error}</div>}
              {renderButtonAsPressed && <Button onClick={updateOptIn} className="w-[174px]">
                Confirm
              </Button>}
            </div>
          }
      </div>
}

export default OptIntoPetrovButton;


