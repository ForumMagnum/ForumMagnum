"use client";
import { useForumType } from '@/components/hooks/useForumType';
import React from "react";
import { useQueryWithLoadMore } from "@/components/hooks/useQueryWithLoadMore";
import { sequenceGetPageUrl } from "@/lib/collections/sequences/helpers";
import { Link } from "@/lib/reactRouterWrapper";
import { defaultSequenceBannerIdSetting } from "@/lib/instanceSettings";
import { PROFILE_PAGE_ARTICLE_LINK_CLASSES, TabPanel } from "./profileStyles";
import { cssUrl } from "./userProfilePageUtil";
import LoadMore from "@/components/common/LoadMore";
import { gql } from "@/lib/generated/gql-codegen";
import { z } from "zod";

const SEQUENCES_INITIAL_LIMIT = 8;
const SEQUENCES_LOAD_MORE_COUNT = 16;

const ProfileSequencesQuery = gql(`
  query ProfileSequencesQuery($selector: SequenceSelector, $limit: Int, $enableTotal: Boolean) {
    sequences(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...SequenceContinueReadingFragment
      }
      totalCount
    }
  }
`);

export const profilePageSequencesTabSettingsSchema = z.object({});
export type ProfilePageSequencesTabSettings = z.infer<typeof profilePageSequencesTabSettingsSchema>;

export const defaultProfilePageSequencesTabSettings: ProfilePageSequencesTabSettings = {};

export function ProfilePageSequencesTabSettingsForm({
  settings,
  onChange,
}: {
  settings: ProfilePageSequencesTabSettings,
  onChange: (settings: ProfilePageSequencesTabSettings) => void,
}) {
  void settings;
  void onChange;
  return null;
}

export function ProfilePageSequencesTabContents({user, settings}: {
  user: UsersProfile,
  settings: ProfilePageSequencesTabSettings,
}) {
  void settings;
  const { forumType } = useForumType();
  const userId = user._id;

  const { data: sequencesData, loadMoreProps } = useQueryWithLoadMore(ProfileSequencesQuery, {
    skip: !userId,
    variables: {
      selector: userId ? { userProfile: { userId } } : undefined,
      limit: SEQUENCES_INITIAL_LIMIT,
      enableTotal: true,
    },
    itemsPerPage: SEQUENCES_LOAD_MORE_COUNT,
    fetchPolicy: "cache-and-network",
  });
  const sequences = sequencesData?.sequences?.results ?? [];

  return <TabPanel className="pt-5">
    <div className="grid grid-cols-[repeat(2,1fr)] gap-5 px-0 py-2 max-[631px]:grid-cols-[1fr] max-[631px]:gap-6">
      {sequences.map((sequence) => {
        const imageId = sequence.gridImageId || defaultSequenceBannerIdSetting.get(forumType);
        return (
          <article key={sequence._id} className="relative flex flex-col overflow-visible transition-opacity duration-150">
            <Link
              to={sequenceGetPageUrl(sequence)}
              className={PROFILE_PAGE_ARTICLE_LINK_CLASSES}
            >
              <div
                className="aspect-5/2 w-full rounded-[4px] bg-[light-dark(#fcfbf8,#262626)] bg-cover bg-center"
                style={{
                  backgroundImage: cssUrl(`https://res.cloudinary.com/lesswrong-2-0/image/upload/c_fill,dpr_2.0,g_custom,h_380,q_auto,w_1200/v1/${imageId}`),
                }}
              />
              <div className="bg-transparent px-0 py-2.5">
                <h3 className="m-0 rounded-t-none rounded-b-[8px] border-t-0 font-header text-[15px] leading-[1.3] font-normal tracking-[0.03em] text-normal [font-variant:small-caps]">{sequence.title}</h3>
              </div>
            </Link>
          </article>
        );
      })}
    </div>
    <LoadMore {...loadMoreProps} />
  </TabPanel>
}
