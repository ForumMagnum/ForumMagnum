"use client";
import classNames from 'classnames';
import { useForumType } from '@/components/hooks/useForumType';
import React, { Suspense } from "react";
import { gql } from "@/lib/generated/gql-codegen";
import { useSuspenseQuery } from "@/lib/crud/useQuery";
import { userCanEditUser, userGetDisplayName } from "@/lib/collections/users/helpers";
import { userGetEditUrl } from "@/lib/vulcan-users/helpers";
import { userIsAdminOrMod } from "@/lib/vulcan-users/permissions";
import { getUserFromResults } from "@/components/users/UsersProfile";
import { useCurrentUser } from "@/components/common/withUser";
import UsersNameWithModal from "@/components/ultraFeed/UsersNameWithModal";
import LWTooltip from "@/components/common/LWTooltip";
import EditIcon from "@/lib/vendor/@material-ui/icons/src/Edit";
import VisibilityOutlinedIcon from "@/lib/vendor/@material-ui/icons/src/VisibilityOutlined";
import { Link } from "@/lib/reactRouterWrapper";
import { nofollowKarmaThreshold } from "@/lib/instanceSettings";
import Error404 from "@/components/common/Error404";
import { StatusCodeSetter } from "@/components/next/StatusCodeSetter";
import { UserProfileTopPostsSection } from "./UserProfileTopPostsSection";
import { ProfilePageTabbedSection } from "./ProfilePageTabbedSection";
import { ProfilePageMobileBio, ProfilePageSidebar } from "./ProfilePageSidebar";

const PROFILE_MAIN_CLASSES = "mx-auto my-0 w-full max-w-[1100px] bg-transparent px-20 pt-[53px] pb-[60px] text-normal max-[901px]:px-[30px] max-[901px]:pt-10 max-[901px]:pb-[50px] max-[751px]:px-[25px] max-[751px]:pt-[35px] max-[751px]:pb-[45px] max-[631px]:px-5 max-[631px]:pt-[30px] max-[631px]:pb-10";
const PROFILE_ACTION_ICON_LINK_CLASSES = "inline-flex cursor-pointer items-center justify-center text-grey-alpha no-underline hover:opacity-67 focus-visible:rounded-[2px] focus-visible:outline focus-visible:outline-offset-2 focus-visible:outline-grey-alpha";

const ProfileUserQuery = gql(`
  query ProfileUserQuery($selector: UserSelector, $limit: Int, $enableTotal: Boolean) {
    users(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...UsersProfile
      }
      totalCount
    }
  }
`);

export default function ProfilePage({slug}: {
  slug: string
}) {
  const { data: userData } = useSuspenseQuery(ProfileUserQuery, {
    variables: {
      selector: { usersProfile: { slug } },
      limit: 1,
      enableTotal: false,
    },
    fetchPolicy: "cache-and-network",
  });
  const user = getUserFromResults(userData?.users?.results);

  if (!user) {
    return <div className="block min-h-[calc(100vh_-_60px)]">
      <main className={PROFILE_MAIN_CLASSES}>
        <Error404 />
      </main>
    </div>;
  }

  return <>
    <StatusCodeSetter status={200}/>
    <ProfilePageInner user={user} />
  </>
}

function ProfilePageInner({user}: {
  user: UsersProfile
}) {
  const { forumType } = useForumType();
  const userId = user?._id;
  const bioNoFollow = user.karma < nofollowKarmaThreshold.get(forumType);

  const currentUser = useCurrentUser();

  return (
    <div className={classNames(
      "relative box-border min-h-screen w-full overflow-hidden bg-transparent text-normal **:box-border max-lg:-mt-[50px] max-md:-mt-2.5",
      // Cancel the centralColumn padding-top so the profile page sits flush
      "-mt-[50px]",
    )}>
      <div className="block min-h-[calc(100vh_-_60px)]">
        <main className={PROFILE_MAIN_CLASSES}>
          <div className="mb-[15px] grid grid-cols-[1fr_auto_1fr] items-center border-b border-[light-dark(rgba(140,110,70,.14),--alpha(var(--lw-color-grey-alpha)/28%))] pb-2.5">
            <h1 className="col-2 mx-0 mt-0 mb-0.5 text-center font-header text-[2.3rem] leading-[1.1] font-normal -tracking-[0.02em] text-normal">
              <UsersNameWithModal
                user={user}
                className="[font-family:inherit] [font-size:inherit] [font-weight:inherit] tracking-[inherit] text-inherit no-underline hover:text-inherit hover:no-underline"
                tooltipPlacement="bottom-start"
              />
            </h1>
            <Suspense>
              <ProfileHeaderActions user={user} />
            </Suspense>
          </div>
          {!user.hideProfileTopPosts && <UserProfileTopPostsSection user={user}/>}

          <Suspense>
            <ProfilePageMobileBio user={user} bioNoFollow={bioNoFollow}/>
          </Suspense>

          <section className="mt-[30px] flex gap-[25px] max-[631px]:flex-col">
            <ProfilePageTabbedSection user={user} />
            <Suspense>
              <ProfilePageSidebar user={user} bioNoFollow={bioNoFollow}/>
            </Suspense>
          </section>
        </main>
      </div>
    </div>
  );
}

function ProfileHeaderActions({user}: {
  user: UsersProfile
}) {
  const { forumType } = useForumType();
  const currentUser = useCurrentUser();
  const canEditProfile = !!user && userCanEditUser(currentUser, user);
  const canModerateUserProfile = userIsAdminOrMod(currentUser);
  const username = userGetDisplayName(user, forumType);

  if (!canEditProfile && !canModerateUserProfile) return null;

  return (
    <div className="relative top-0.5 col-3 inline-flex items-center gap-2 justify-self-end">
      {canEditProfile && (
        <LWTooltip title="Edit profile" placement="bottom">
          <Link
            to={userGetEditUrl(user, currentUser)}
            className={PROFILE_ACTION_ICON_LINK_CLASSES}
            aria-label={`Edit ${username}'s profile`}
          >
            <EditIcon className="text-[16px]" />
          </Link>
        </LWTooltip>
      )}
      {canModerateUserProfile && (
        <LWTooltip title="Supermod page" placement="bottom">
          <Link
            to={`/admin/supermod?user=${user._id}`}
            className={PROFILE_ACTION_ICON_LINK_CLASSES}
            aria-label={`${username}'s supermod page`}
          >
            <VisibilityOutlinedIcon className="text-[16px]" />
          </Link>
        </LWTooltip>
      )}
    </div>
  )
}
