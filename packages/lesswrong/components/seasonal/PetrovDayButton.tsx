import { useForumType } from '@/components/hooks/useForumType';
import { useUpdateCurrentUser } from '../hooks/useUpdateCurrentUser';
import React, { useState } from 'react';
import TextField from '@/lib/vendor/@material-ui/core/src/TextField';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import { Link } from '../../lib/reactRouterWrapper';
import { useCurrentUser } from '../common/withUser';
import { petrovGamePostIdSetting, petrovPostIdSetting } from '@/lib/instanceSettings';
import { useMutation } from "@apollo/client/react";
import { gql } from '@/lib/generated/gql-codegen';
import { useMessages } from "../common/withMessages";
import {
  getPetrovDayKarmaThreshold,
  userCanLaunchPetrovMissile,
  usersAboveKarmaThresholdHardcoded20220922
} from "../../lib/petrovHelpers";
import LWTooltip from "../common/LWTooltip";
import LoginPopupButton from "../users/LoginPopupButton";
import { Typography } from "../common/Typography";
import { petrovDayLaunchCode } from '@/lib/collections/petrovDayActions/constants';
import { WrappedReactMapGL } from '../community/WrappedReactMapGL';

// This component is (most likely) going to be used once-a-year on Petrov Day (sept 26th)
// see this post:
// https://www.lesswrong.com/posts/vvzfFcbmKgEsDBRHh/honoring-petrov-day-on-lesswrong-in-2019

const KARMA_THRESHOLD_CLASSES = "mt-2 mb-4 flex flex-col items-center";
const BUTTON_HOVER_CLASSES = "hidden cursor-pointer group-hover/button:inline-block";
const BUTTON_DEFAULT_CLASSES = "cursor-pointer group-hover/button:hidden";

const PetrovDayButton = ({alreadyLaunched}: {
  refetch?: any,
  alreadyLaunched?: boolean,
}) => {
  const { forumType } = useForumType();
  const currentUser = useCurrentUser()
  const { petrovPressedButtonDate } = (currentUser || {}) as any;
  const [pressed, setPressed] = useState(false) //petrovPressedButtonDate)
  const [launchCode, setLaunchCode] = useState('')


  const [ mutate ] = useMutation(gql(`
    mutation launchPetrovMissile($launchCode: String) {
      PetrovDayLaunchMissile(launchCode: $launchCode) {
        launchCode
      }
    }
  `));
  
  const { flash } = useMessages();
  const updateCurrentUser = useUpdateCurrentUser();
  
  const pressButton = () => {
    setPressed(true)
    void updateCurrentUser({
      petrovPressedButtonDate: new Date()
    });
  }

  const updateLaunchCode = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    if (!alreadyLaunched) {
      setLaunchCode(event.target.value)
    }
  }

  const launch = async () => {
    if (!currentUser) return
    void mutate({ variables: { launchCode } })
    
    if (launchCode !== petrovDayLaunchCode) {
      flash({ messageString: "incorrect code, missile launch aborted", type: 'failure'});
    } else {
      flash({ messageString: "missiles launched!! i hope you made good choices...", type: 'success'});
    }
    
  }

  const renderButtonAsPressed = !!petrovPressedButtonDate || pressed
  const renderLaunchButton = (launchCode?.length >= 8)
  
  const currentKarmaThreshold = getPetrovDayKarmaThreshold(forumType)
  const disableLaunchButton = !userCanLaunchPetrovMissile(currentUser, forumType)
  
  const beforePressMessage = <p>press button to initiate missile launch procedure</p>
  const afterPressMessage = disableLaunchButton ? <p>You are not authorized to initiate a missile strike at this time. Try again later.</p> : <p>enter launch code to initiate missile strike</p>

  return (
    <div className="relative z-petrov-day-button h-[520px] type-comment">
      <WrappedReactMapGL
        zoom={2}
        width="100%"
        height="100%"
      />
      <div className="absolute top-0 left-0 flex h-[520px] w-full items-center justify-center bg-panel-darken40">

        {<div className="flex flex-col items-center rounded-[5px] bg-grey-100 px-6 py-4 shadow-[0_0_10px_var(--lw-color-grey-800)]">
          <Typography variant="display1" className={KARMA_THRESHOLD_CLASSES}>
            <Link className={KARMA_THRESHOLD_CLASSES} to={"/posts/" + petrovPostIdSetting.get(forumType)}>
              <div>{`Karma Threshold: ${currentKarmaThreshold}`}</div>
              <div className="mt-3 flex flex-col items-center text-[1.6rem]">{`Users above threshold: ${usersAboveKarmaThresholdHardcoded20220922[currentKarmaThreshold]}`}</div>
              {!!currentUser && <div className="flex flex-col items-center text-[1.6rem]">{`Your Karma: ${currentUser.karma}`}</div>}
            </Link>
          </Typography>
          {currentUser ? 
              <div className="group/button size-[189px]">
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
            <div className="group/button size-[189px]">
              <LoginPopupButton title={"Log in if you'd like to push the button"}>
                <div>
                  <img className={BUTTON_DEFAULT_CLASSES} src={"../petrovButtonUnpressedDefault.png"}/>
                  <img className={BUTTON_HOVER_CLASSES} src={"../petrovButtonUnpressedHover.png"}/>
                </div>
              </LoginPopupButton>
            </div>
          }
  
          <div className="flex flex-col items-center">
            {renderButtonAsPressed && <TextField
              onChange={updateLaunchCode}
              placeholder={"Enter The Launch Code"}
              margin="normal"
              variant="outlined"
            />}
            {(renderLaunchButton) && 
              <Button onClick={launch} className="w-[174px]" disabled={disableLaunchButton}>
                Launch
              </Button>
            }
            <div className="mt-3 w-[255px] text-center text-[1.4rem] leading-[1.4em] text-grey-600">
              { renderButtonAsPressed ? afterPressMessage : beforePressMessage }
            </div>
          </div>
          
            <Link to={"/posts/" + petrovGamePostIdSetting.get(forumType)} className="mt-3 text-primary-main">
              Learn More
            </Link>
          </div>}
        </div>
    </div>
  )
}

export default PetrovDayButton;


