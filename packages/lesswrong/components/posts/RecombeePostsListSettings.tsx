import React, { useEffect, useState } from 'react';
import { RecombeeConfiguration } from '../../lib/collections/users/recommendationSettings';
import Input from '@/lib/vendor/@material-ui/core/src/Input';
import TextField from '@/lib/vendor/@material-ui/core/src/TextField';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import isEqual from 'lodash/isEqual';
import { randomId } from '../../lib/random';
import UserSelect from "../form-components/UserSelect";
import LWTooltip from "../common/LWTooltip";

export const RecombeePostsListSettings = ({settings, updateSettings}: {
  settings: RecombeeConfiguration,
  updateSettings: (settings: RecombeeConfiguration) => void,
}) => {
  const [userIdOverride, setUserIdOverride] = useState<string | null>(settings.userId ?? null);
  const [boosterOverride, setBoosterOverride] = useState<string | undefined>(settings.booster);
  const [rotationRateOverride, setRotationRateOverride] = useState<number|undefined>(settings.rotationRate);
  const [rotationTimeOverride, setRotationTimeOverride] = useState<number|undefined>(settings.rotationTime);

  const updateAdminOverrides = (e?: React.FocusEvent | React.MouseEvent, forceUpdate?: boolean, overrides?: Partial<RecombeeConfiguration>) => {
    const { refreshKey: oldRefreshKey, ...oldSettings } = settings;

    const newSettings = {
      userId: userIdOverride ?? undefined,
      booster: boosterOverride,
      rotationRate: rotationRateOverride,
      rotationTime: rotationTimeOverride,
      ...overrides,
    };

    if (forceUpdate || !isEqual(oldSettings, newSettings)) {
      const updatedSettings = {
        ...newSettings,
        ...{ refreshKey: forceUpdate ? randomId() : oldRefreshKey },
      };

      updateSettings(updatedSettings);
    }
  };

  const updateUserIdOverride = (newUserIdOverride: string | null) => {
    updateAdminOverrides(undefined, undefined, { userId: newUserIdOverride ?? undefined });
  };

  const updateBoosterOverride = (e: React.FocusEvent<HTMLInputElement>) => {
    setBoosterOverride(e.target.value);
  };

  const updateRotationRateOverride = (e: React.FocusEvent<HTMLInputElement>) => {
    let newValue: number = parseFloat(e.target.value);
    if (isNaN(newValue)) newValue = 0;
    setRotationRateOverride(newValue);
  };

  const updateRotationTimeOverride = (e: React.FocusEvent<HTMLInputElement>) => {
    let newValue: number = parseFloat(e.target.value);
    if (isNaN(newValue)) newValue = 0;
    setRotationTimeOverride(newValue);
  };

  useEffect(() => {
    setUserIdOverride(settings.userId ?? null);
    setBoosterOverride(settings.booster);
    setRotationRateOverride(settings.rotationRate);
    setRotationTimeOverride(settings.rotationTime);
  }, [settings]);

  return (
    <div className="flex flex-col">
      <div className="flex flex-row items-end">
        <div className="w-[280px] p-2">
          <UserSelect value={userIdOverride} setValue={updateUserIdOverride} label='Override with user' />
        </div>
        <div className="w-[180px] p-2">
          <LWTooltip title="You may penalize an item for being recommended in the near past. For the specific user, rotationRate=1 means maximal rotation, rotationRate=0 means absolutely no rotation. You may also use, for example, rotationRate=0.2 for only slight rotation of recommended items.">
            <label>Rotation Rate:</label>
          </LWTooltip>
          <Input type="number" id="rotationRate" value={rotationRateOverride} onChange={updateRotationRateOverride} onBlur={updateAdminOverrides} />
        </div>
        <div className="w-[180px] p-2">
          <LWTooltip title="Taking Rotation Rate into account, specifies how long it takes for an item to recover from the penalization. For example, rotationTime=2 means that items recommended less than 2 hours ago are penalized.">
            <label>Rotation Time(hours):</label>
          </LWTooltip>
          <Input type="number" id="rotationTime" value={rotationTimeOverride} onChange={updateRotationTimeOverride} onBlur={updateAdminOverrides} />
        </div>
        <Button className="self-center bg-grey-alpha/10" onClick={() => updateAdminOverrides(undefined, true)}>Refresh</Button>
      </div>

      <div className="flex flex-row items-end">
        <div className="w-[180px] p-2">
          <LWTooltip title={`Number-returning “ReQL” expression, which allows you to boost the recommendation rate of some items based on the values of their attributes. e.g. "if ‘curated’ then 1.5 else 1"`}>
            <label>Booster ReQL:</label>
          </LWTooltip>
          {/* <Input type="text" id="booster" value={boosterOverride} onChange={updateBoosterOverride} onBlur={updateAdminOverrides} className={classes.boosterOverride} multiline /> */}
          <TextField id="booster" value={boosterOverride} onChange={updateBoosterOverride} onBlur={updateAdminOverrides} className="w-[600px]" multiline />
        </div>
      </div>
    </div>
  );
}
 
export default RecombeePostsListSettings;


