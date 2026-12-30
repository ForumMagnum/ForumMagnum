import React from 'react';
import { getCommunityPath, getAllTagsPath } from '@/lib/pathConstants';
import { REVIEW_YEAR } from '../../../lib/reviewUtils';
import { useForumType } from '@/components/hooks/useForumType';
import { aboutPostIdSetting, faqPostIdSetting } from '@/lib/instanceSettings';

import { compassIcon } from '../../icons/compassIcon';
import { questionsGlobeIcon } from '../../icons/questionsGlobeIcon';
import { conceptsIcon } from '../../icons/conceptsIcon';
import { communityGlobeIcon } from '../../icons/communityGlobeIcon';
import { BookIcon } from '../../icons/bookIcon'
import { allPostsIcon } from '../../icons/allPostsIcon';
import { AboutQuestionIcon } from '../../icons/aboutQuestionIcon';

import { SubscribeWidget } from '../SubscribeWidget';
import EventsList from './EventsList';
import TabNavigationDivider from './TabNavigationDivider';
import TabNavigationItem from './TabNavigationItem';
import { useTabNavigationMenuContext } from './TabNavigationMenuContext';

const LessWrongMenuItems = () => {
  const { variant, onClickItem } = useTabNavigationMenuContext();
  const { forumType } = useForumType();
  const isFullMenu = variant === 'full';

  return <>
    <TabNavigationItem
      id="home"
      title="Home"
      link="/"
      icon={compassIcon}
      tooltip="Latest posts, comments and curated content."
    />
    <TabNavigationItem
      id="allPosts"
      title="All Posts"
      link="/allPosts"
      icon={allPostsIcon}
      tooltip="See all posts, filtered and sorted however you like."
    />
    <TabNavigationItem
      id="concepts"
      title="Concepts"
      link={getAllTagsPath()}
      icon={conceptsIcon}
      tooltip={<div>
        Get an overview over all the concepts used on LessWrong
      </div>}
    />
    <TabNavigationItem
      id="library"
      title="Library"
      link="/library"
      icon={<BookIcon />}
      tooltip="Curated collections of LessWrong's best writing."
    />
    <TabNavigationItem
      subItem
      id="bestoflesswrong"
      title="Best of LessWrong"
      link="/bestoflesswrong"
      tooltip={"Top posts from the Annual Review (2018 through " + REVIEW_YEAR + ")"}
    />
    <TabNavigationItem
      subItem
      id="highlights"
      title="Sequence Highlights"
      link="/highlights"
      tooltip="A curated selection of Eliezer's sequences, covering important background material for participating in the LessWrong community (50 posts, approx. 7 hour read)"
    />
    <TabNavigationItem
      subItem
      id="r-az"
      title="Rationality: A-Z"
      link="/rationality"
      tooltip={<div>
        <p>
          LessWrong was founded by Eliezer Yudkowsky. For two years he wrote a blogpost a day about topics including rationality, science, ambition and artificial intelligence.
        </p>
        <p>
          Those posts have been edited down into this introductory collection, recommended for new users.
        </p>
      </div>}
    />
    <TabNavigationItem
      subItem
      id="codex"
      title="The Codex"
      link="/codex"
      tooltip="The Codex is a collection of essays written by Scott Alexander that discuss how good reasoning works, how to learn from the institution of science, and different ways society has been and could be designed."
    />
    <TabNavigationItem
      subItem
      id="hpmor"
      title="HPMOR"
      link="/hpmor"
      tooltip="What if Harry Potter was a scientist? What would you do if the universe had magic in it? A story that illustrates many rationality concepts."
    />
    <TabNavigationItem
      id="events"
      title="Community Events"
      shortTitle="Community"
      link={getCommunityPath()}
      icon={communityGlobeIcon}
      tooltip="Find a meetup near you."
    />
    {isFullMenu && <EventsList onClick={() => onClickItem('eventsList')} />}
    <TabNavigationDivider />
    {isFullMenu && <SubscribeWidget />}
    <TabNavigationItem
      subItem
      id="lwAlbum"
      title="LW the Album"
      link="/posts/hrZAvpLnBTgRhNmgk/you-have-not-been-a-good-user-lesswrong-s-second-album"
    />
    <TabNavigationItem
      subItem
      id="leaderboard"
      title="Leaderboard"
      link="/leaderboard"
    />
    <TabNavigationItem
      subItem
      id="about"
      title="About"
      link="/about"
      postId={aboutPostIdSetting.get(forumType)}
      compactIcon={<AboutQuestionIcon />}
    />
    <TabNavigationItem
      subItem
      id="faq"
      title="FAQ"
      link="/faq"
      postId={faqPostIdSetting.get(forumType)}
    />
  </>;
};

const AlignmentForumMenuItems = () => {
  const { forumType } = useForumType();

  return <>
    <TabNavigationItem
      id="home"
      title="Home"
      link="/"
      icon={compassIcon}
      tooltip="Latest posts, comments and curated content."
    />
    <TabNavigationItem
      id="library"
      title="Library"
      link="/library"
      icon={<BookIcon />}
      tooltip="Curated collections of the AI Alignment Forum's best writing."
    />
    <TabNavigationItem
      id="questions"
      title="Questions"
      link="/questions"
      icon={questionsGlobeIcon}
      tooltip={<div>
        <div>• Ask simple newbie questions.</div>
        <div>• Collaborate on open research questions.</div>
        <div>• Pose and resolve confusions.</div>
      </div>}
    />
    <TabNavigationItem
      id="allPosts"
      title="All Posts"
      link="/allPosts"
      icon={allPostsIcon}
      tooltip="See all posts, filtered and sorted however you like."
    />
    <TabNavigationDivider />
    <TabNavigationItem
      subItem
      id="about"
      title="About"
      link="/about"
      postId={aboutPostIdSetting.get(forumType)}
      compactIcon={<AboutQuestionIcon />}
    />
  </>;
};

const TabNavigationMenuItems = () => {
  const { isAF } = useForumType();
  return isAF ? <AlignmentForumMenuItems /> : <LessWrongMenuItems />;
};

export default TabNavigationMenuItems;
