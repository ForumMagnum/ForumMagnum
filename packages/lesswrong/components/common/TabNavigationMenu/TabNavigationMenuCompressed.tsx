import React from 'react';
import TabNavigationMenuItems from './TabNavigationMenuItems';
import { TabNavigationMenuContext } from './TabNavigationMenuContext';
import { defineStyles } from '@/components/hooks/defineStyles';
import { useStyles } from '@/components/hooks/useStyles';

const styles = defineStyles("TabNavigationMenuCompressed", (theme: ThemeType) => ({
  root: {
    display: "flex",
    flexDirection: "column",
    width:55,
    backgroundColor: theme.palette.grey[100],
    borderRight: theme.palette.border.faint,
    height:"100%",
    color: theme.palette.grey[600],
  },
}))

const TabNavigationMenuCompressed = ({onClickSection}: {
  onClickSection: () => void,
}) => {
  const classes = useStyles(styles);
  return (
    <div className={classes.root}>
      <TabNavigationMenuContext.Provider value={{variant: 'compressed', onClickItem: onClickSection}}>
        <TabNavigationMenuItems />
      </TabNavigationMenuContext.Provider>
    </div>
  )
};

export default TabNavigationMenuCompressed;


