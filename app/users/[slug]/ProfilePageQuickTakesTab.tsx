import { TabPanel } from "./profileStyles";
import { UltraFeedContextProvider } from "@/components/ultraFeed/UltraFeedContextProvider";
import { UltraFeedObserverProvider } from "@/components/ultraFeed/UltraFeedObserver";
import { OverflowNavObserverProvider } from "@/components/ultraFeed/OverflowNavObserverContext";
import QuickTakesListItem from "@/components/quickTakes/QuickTakesListItem";
import LoadMore from "@/components/common/LoadMore";
import Loading from "@/components/vulcan-core/Loading";
import { useQueryWithLoadMore } from "@/components/hooks/useQueryWithLoadMore";
import { gql } from "@/lib/generated/gql-codegen";
import { z } from "zod";

const ProfilePageQuickTakesTabQuery = gql(`
  query ProfilePageQuickTakesTab($selector: CommentSelector, $limit: Int, $enableTotal: Boolean) {
    comments(selector: $selector, limit: $limit, enableTotal: $enableTotal) {
      results {
        ...FrontpageShortformComments
      }
      totalCount
    }
  }
`);

export const profilePageQuickTakesTabSettingsSchema = z.object({});
export type ProfilePageQuickTakesTabSettings = z.infer<typeof profilePageQuickTakesTabSettingsSchema>;

export const defaultProfilePageQuickTakesTabSettings: ProfilePageQuickTakesTabSettings = {};

export function ProfilePageQuickTakesTabSettingsForm({
  settings,
  onChange,
}: {
  settings: ProfilePageQuickTakesTabSettings,
  onChange: (settings: ProfilePageQuickTakesTabSettings) => void,
}) {
  void settings;
  void onChange;
  return null;
}

export function ProfilePageQuickTakesTabContents({user, settings}: {
  user: UsersProfile,
  settings: ProfilePageQuickTakesTabSettings,
}) {
  void settings;
  const {data, loading, loadMoreProps} = useQueryWithLoadMore(ProfilePageQuickTakesTabQuery, {
    variables: {
      selector: {shortform: {userId: user._id}},
      limit: 20,
      enableTotal: true,
    },
    fetchPolicy: "cache-and-network",
  });
  const quickTakes = data?.comments?.results;

  return (
    <TabPanel>
      <UltraFeedContextProvider openInNewTab={true}>
        <UltraFeedObserverProvider incognitoMode={false}>
          <OverflowNavObserverProvider>
            <div className="mt-4">
              <div className="flex flex-col gap-3">
                {quickTakes?.map((quickTake: FrontpageShortformComments) => (
                  <div key={quickTake._id} className="border border-[light-dark(rgba(72,94,144,0.16),rgba(255,255,255,.2))]">
                    <QuickTakesListItem key={quickTake._id} quickTake={quickTake} linesToDisplay={3} />
                  </div>
                ))}
                {loading && <Loading />}
                {!loadMoreProps.hidden && <LoadMore {...loadMoreProps} />}
              </div>
            </div>
          </OverflowNavObserverProvider>
        </UltraFeedObserverProvider>
      </UltraFeedContextProvider>
    </TabPanel>
  );
}
