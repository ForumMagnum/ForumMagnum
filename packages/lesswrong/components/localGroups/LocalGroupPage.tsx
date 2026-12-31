import React from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import { userCanPost } from '@/lib/collections/users/helpers';
import { useCurrentUser } from '../common/withUser';
import qs from 'qs'
import { userCanDo, userIsAdmin } from '../../lib/vulcan-users/permissions';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import { FacebookIcon, MeetupIcon, RoundFacebookIcon, SlackIcon } from './GroupLinks';
import EmailIcon from '@/lib/vendor/@material-ui/icons/src/Email';
import LocationIcon from '@/lib/vendor/@material-ui/icons/src/LocationOn';
import { GROUP_CATEGORIES } from "@/lib/collections/localgroups/groupTypes";
import Person from '@/lib/vendor/@material-ui/icons/src/Person';
import { useQuery } from "@/lib/crud/useQuery";
import { gql } from "@/lib/generated/gql-codegen";
import ForumIcon from "../common/ForumIcon";
import CommunityMapWrapper from "./CommunityMapWrapper";
import SingleColumnSection from "../common/SingleColumnSection";
import SectionTitle from "../common/SectionTitle";
import PostsList2 from "../posts/PostsList2";
import Loading from "../vulcan-core/Loading";
import SectionButton from "../common/SectionButton";
import NotifyMeButton from "../notifications/NotifyMeButton";
import SectionFooter from "../common/SectionFooter";
import GroupFormLink from "./GroupFormLink";
import { ContentItemBody } from "../contents/ContentItemBody";
import Error404 from "../common/Error404";
import CloudinaryImage2 from "../common/CloudinaryImage2";
import ContentStyles from "../common/ContentStyles";
import { Typography } from "../common/Typography";
import HoverOver from "../common/HoverOver";
import LocalGroupSubscribers from "./LocalGroupSubscribers";
import UsersNameDisplay from "../users/UsersNameDisplay";
import { useQueryWithLoadMore } from "@/components/hooks/useQueryWithLoadMore";
import { StatusCodeSetter } from '../next/StatusCodeSetter';

const PostsListMultiQuery = gql(`
  query multiPostLocalGroupPageQuery($selector: PostSelector, $limit: Int, $enableTotal: Boolean) {
    posts(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...PostsList
      }
      totalCount
    }
  }
`);

const localGroupsHomeFragmentQuery = gql(`
  query LocalGroupPage($documentId: String) {
    localgroup(input: { selector: { documentId: $documentId } }, allowNull: true) {
      result {
        ...localGroupsHomeFragment
      }
    }
  }
`);

const EXTERNAL_LINK_BTN_CLASSES = "pl-3.5 text-[13px] normal-case shadow-none [&_svg]:mr-2.5 [&_svg]:w-[17px]";

const LocalGroupPage = ({ documentId: groupId }: {
  documentId: string,
  groupId?: string,
}) => {
  const currentUser = useCurrentUser();

  const { loading: groupLoading, data } = useQuery(localGroupsHomeFragmentQuery, {
    variables: { documentId: groupId },
  });
  const group = data?.localgroup?.result;
  
  const { data: dataUpcomingEvents, loading: upcomingEventsLoading, loadMoreProps: upcomingEventsLoadMoreProps } = useQueryWithLoadMore(PostsListMultiQuery, {
    variables: {
      selector: { upcomingEvents: { groupId } },
      limit: 2,
      enableTotal: true,
    },
    fetchPolicy: 'cache-and-network',
    nextFetchPolicy: "cache-first",
    itemsPerPage: 6,
  });

  const upcomingEvents = dataUpcomingEvents?.posts?.results;

  const { data: dataTbdEvents, loading: tbdEventsLoading, loadMoreProps: tbdEventsLoadMoreProps } = useQueryWithLoadMore(PostsListMultiQuery, {
    variables: {
      selector: { tbdEvents: { groupId } },
      limit: 2,
      enableTotal: true,
    },
    fetchPolicy: 'cache-and-network',
    nextFetchPolicy: "cache-first",
    itemsPerPage: 6,
  });

  const tbdEvents = dataTbdEvents?.posts?.results;

  const { data: dataPostsList, loading: pastEventsLoading, loadMoreProps: pastEventsLoadMoreProps } = useQueryWithLoadMore(PostsListMultiQuery, {
    variables: {
      selector: { pastEvents: { groupId } },
      limit: 2,
      enableTotal: true,
    },
    fetchPolicy: 'cache-and-network',
    nextFetchPolicy: "cache-first",
    itemsPerPage: 6,
  });

  const pastEvents = dataPostsList?.posts?.results;

  if (groupLoading) return <Loading />
  if (!group || group.deleted) return <Error404 />

  const { html = ""} = group.contents || {}
  const htmlBody = {__html: html ?? ""}
  const isAdmin = userIsAdmin(currentUser);
  const isGroupAdmin = currentUser && group.organizerIds.includes(currentUser._id);

  const groupNameHeading = <span>
    {group.inactive ? <span className="mr-2.5 text-grey-500">[Inactive]</span> : null}{group.name}
  </span>

  // by default, we try to show the map at the top if the group has a location
  let topSection = (group.googleLocation && !group.isOnline) ? <CommunityMapWrapper
    className="h-[250px]! max-md:-mx-2 md:-mt-[50px]"
    terms={{view: "events", groupId: groupId}}
    groupQueryTerms={{view: "single", groupId: groupId}}
    hideLegend={true}
    mapOptions={{zoom: 11, center: group.googleLocation.geometry.location, initialOpenWindows:[groupId]}}
  /> : <div className="md:-mt-[50px]"></div>;
  let smallMap: React.ReactNode;
  // if the group has a banner image, show that at the top instead, and move the map down
  if (group.bannerImageId) {
    topSection = <div className="max-md:-mx-2 md:-mt-[50px]">
      <CloudinaryImage2 imgProps={{ar: '191:100', w: '765'}} publicId={group.bannerImageId} className="mx-auto my-0 block max-w-full object-cover" />
    </div>
    smallMap = (group.googleLocation && !group.isOnline) && <CommunityMapWrapper
      className="mx-0! mt-0 h-[260px]! max-w-[450px] max-sm:h-[200px]! max-sm:max-w-none"
      terms={{view: "events", groupId: groupId}}
      groupQueryTerms={{view: "single", groupId: groupId}}
      hideLegend={true}
      mapOptions={{zoom: 5, center: group.googleLocation.geometry.location}}
    />
  }
  
  const groupHasContactInfo = group.facebookLink || group.facebookPageLink || group.meetupLink || group.slackLink || group.website || group.contactInfo
  
  let upcomingEventsList = <PostsList2 terms={{view: 'upcomingEvents', groupId: groupId}} />
  let tbdEventsList: React.JSX.Element|null = <PostsList2 terms={{view: 'tbdEvents', groupId: groupId}} showNoResults={false} />
  
  let pastEventsList: React.JSX.Element|null = <>
    <Typography variant="headline" className="mt-10 mb-4">
      Past Events
    </Typography>
    <PostsList2 terms={{view: 'pastEvents', groupId: groupId}} />
  </>
  
  const canCreateEvent = currentUser && userCanPost(currentUser);
  const canEditGroup = (currentUser && group)
    && group.organizerIds.includes(currentUser._id)
      ? userCanDo(currentUser, 'localgroups.edit.own')
      : userCanDo(currentUser, `localgroups.edit.all`)

  return (
    <div>
      <StatusCodeSetter status={200}/>
      {topSection}
      <SingleColumnSection>
        <div className="mt-6 flex items-baseline justify-between gap-x-5 max-sm:block">
          <div>
            <SectionTitle title={groupNameHeading} noTopMargin />

            <div className="mb-[5px] flex items-center type-body2 text-slightly-dim2">
              <Person className="text-[20px]"/>
              <div className="ml-[5px]">
                Organized by: {group.organizers.map((user, i) => <React.Fragment key={user._id}>
                  {(i>0) && <>,&nbsp;</>}
                  <UsersNameDisplay user={user} tooltipPlacement="bottom-start"/>
                </React.Fragment>)}
              </div>
            </div>

            <div className="flex items-center gap-x-[5px] type-body2 text-slightly-dim2">
              <LocationIcon className="text-[20px]" />
              {group.isOnline ? 'Online Group' : group.location}
            </div>
            {!!group.categories?.length && <div className="mt-4 flex gap-x-2.5">
              {group.categories.map(category => {
                return <div key={category} className="rounded-[4px] border border-grey-300 bg-panel-default px-3 py-1.5 text-[12px] text-grey-600">{GROUP_CATEGORIES.find(option => option.value === category)?.label}</div>
              })}
            </div>}
          </div>
          <div>
            {currentUser && <SectionButton className="mx-1 mt-2 mb-5 justify-end max-sm:mt-[30px] max-sm:justify-start">
              <NotifyMeButton
                showIcon
                document={group}
                subscribeMessage="Subscribe to group"
                unsubscribeMessage="Unsubscribe from group"
              />
            </SectionButton>}
            <SectionFooter className="max-sm:justify-start!">
              {canCreateEvent && <SectionButton>
                  <HoverOver
                    disabled={false}
                    title={<div>
                      Note: If this is a recurring event, you might want to open the menu on a previous event and choose Duplicate Event.
                    </div>}
                  >
                    <Link to={`/newPost?${qs.stringify({eventForm: true, groupId})}`}>
                      New event
                    </Link>
                  </HoverOver>
                </SectionButton>}
              {canEditGroup &&
                  <GroupFormLink documentId={groupId} />
              }
            </SectionFooter>
          </div>
        </div>
        
        <ContentStyles contentType="post" className="mt-6 mb-5 max-sm:ml-0">
          {group.contents && <ContentItemBody
            dangerouslySetInnerHTML={htmlBody}
            className="p-2"
            description={`group ${groupId}`}
          />}
        </ContentStyles>

        <PostsList2 terms={{view: 'nonEventGroupPosts', groupId: groupId}} showNoResults={false} />
        
        {(groupHasContactInfo || smallMap) && <div className="mt-10 flex justify-between gap-x-10 max-sm:block">
          {groupHasContactInfo && <div className="flex-none">
            <Typography variant="headline" className="mb-4">
              Contact Us
            </Typography>
            <div>
              {group.facebookLink && <div className="mb-4">
                <Button
                  variant="contained" color="primary"
                  href={group.facebookLink}
                  target="_blank" rel="noopener noreferrer"
                  className={EXTERNAL_LINK_BTN_CLASSES}
                >
                  <FacebookIcon className="text-[13px]" />
                  See our Facebook group
                </Button>
              </div>}
              {group.facebookPageLink && <div className="mb-4">
                <Button
                  variant="contained" color="primary"
                  href={group.facebookPageLink}
                  target="_blank" rel="noopener noreferrer"
                  className={EXTERNAL_LINK_BTN_CLASSES}
                >
                  <RoundFacebookIcon className="text-[14px]" />
                  Learn more on our Facebook page
                </Button>
              </div>}
              {group.meetupLink && <div className="mb-4">
                <Button
                  variant="contained" color="primary"
                  href={group.meetupLink}
                  target="_blank" rel="noopener noreferrer"
                  className={EXTERNAL_LINK_BTN_CLASSES}
                >
                  <MeetupIcon className="text-[15px]" />
                  Find us on Meetup
                </Button>
              </div>}
              {group.slackLink && <div className="mb-4">
                <Button
                  variant="contained" color="primary"
                  href={group.slackLink}
                  target="_blank" rel="noopener noreferrer"
                  className={EXTERNAL_LINK_BTN_CLASSES}
                >
                  <SlackIcon className="text-[14px]" />
                  Join us on Slack
                </Button>
              </div>}
              {group.website && <div className="mb-4">
                <Button
                  variant="outlined" color="primary"
                  href={group.website}
                  target="_blank" rel="noopener noreferrer"
                  className={EXTERNAL_LINK_BTN_CLASSES}
                >
                  <ForumIcon icon="Link" className="[--icon-size:17px]" />
                  Explore our website
                </Button>
              </div>}
              {group.contactInfo && <div className="mb-4">
                <Button variant="outlined" color="primary" href={`mailto:${group.contactInfo}`} className={EXTERNAL_LINK_BTN_CLASSES}>
                  <EmailIcon className="text-[17px]" />
                  Email the organizers
                </Button>
              </div>}
            </div>
          </div>}
          {smallMap}
        </div>}

        <Typography variant="headline" className="mt-10 mb-4">
          Upcoming Events
        </Typography>
        {upcomingEventsList}

        {tbdEventsList}

        {pastEventsList}
        
        {((isAdmin || isGroupAdmin)) && <LocalGroupSubscribers groupId={groupId}/>}
      </SingleColumnSection>
    </div>
  );
}

export default LocalGroupPage;
