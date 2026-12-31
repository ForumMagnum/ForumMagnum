import { useForumType } from '@/components/hooks/useForumType';
import React from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import { petrovPostIdSetting } from '@/lib/instanceSettings';
import { Typography } from "../common/Typography";

// This component is (most likely) going to be used once-a-year on Petrov Day (sept 26th)
// see this post:
// https://www.lesswrong.com/posts/vvzfFcbmKgEsDBRHh/honoring-petrov-day-on-lesswrong-in-2019

const PetrovDayLossScreen = () => {
  const { forumType } = useForumType();

  return (
    <div className="fixed top-0 left-0 z-petrov-day-loss flex h-screen w-full flex-col items-center justify-center bg-always-black bg-[url(/petrov/mushroomCloud.jpg)] bg-fixed bg-center bg-no-repeat type-comment">
      <Typography variant="display3" className="mb-10 text-always-white">
        <Link to={"/posts/QtyKq4BDyuJ3tysoK/9-26-is-petrov-day"}>Petrov Day</Link>
      </Typography>
      <Link className="text-always-white" to={"/posts/" + petrovPostIdSetting.get(forumType)}>What happened?</Link>
    </div>
  )
}

export default PetrovDayLossScreen;

