"use client";

import React, { useState } from 'react';
import noop from 'lodash/noop';
import SingleColumnSection from "../common/SingleColumnSection";
import ShortformThreadList from "./ShortformThreadList";
import SectionTitle from "../common/SectionTitle";
import SettingsColumn from "../common/SettingsColumn";
import SettingsButton from "../icons/SettingsButton";
import { useLocation } from '@/lib/routeUtil';
import { objectKeys } from '@/lib/utils/typeGuardUtils';
import type { SettingsOption } from '@/lib/collections/posts/dropdownOptions';

const sortOptions = {
  magic: { label: 'Magic (New & Upvoted)' },
  top: { label: 'Top' },
  recentComments: { label: 'Recent Comments' },
  new: { label: 'New' },
  old: { label: 'Old' },
} satisfies Partial<Record<CommentSortingMode, SettingsOption>>;

const ShortformPage = () => {
  const { query } = useLocation();
  const [showSettings, setShowSettings] = useState(false);
  const currentSorting = objectKeys(sortOptions).find(sort => sort === query.sortBy) ?? 'recentComments';

  return (
    <SingleColumnSection>
      <div className="m-auto max-w-[680px]">
        <SectionTitle title={"Quick Takes"}>
          <button
            type="button"
            className="border-none bg-transparent p-0"
            onClick={() => setShowSettings(!showSettings)}
            aria-label="Quick Takes sort settings"
            aria-expanded={showSettings}
            aria-controls="quick-takes-settings"
          >
            <SettingsButton label={`Sorted by ${sortOptions[currentSorting].label}`} />
          </button>
        </SectionTitle>
        {showSettings && <div id="quick-takes-settings" className="mb-4 bg-panel-default pt-3 pr-6 pb-2 pl-3">
          <SettingsColumn
            type="sortBy"
            title="Sorted by:"
            options={sortOptions}
            currentOption={currentSorting}
            setSetting={noop}
            nofollow
          />
        </div>}
        <ShortformThreadList sortBy={currentSorting} />
      </div>
    </SingleColumnSection>
  )
}

export default ShortformPage;


