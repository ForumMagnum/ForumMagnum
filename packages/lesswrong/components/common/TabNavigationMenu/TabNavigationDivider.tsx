import React from 'react';
import { defineStyles, useStyles } from '@/components/hooks/useStyles';
import SimpleDivider from "../../widgets/SimpleDivider";
import { iconWidth } from './TabNavigationItem';
import { useTabNavigationMenuContext } from './TabNavigationMenuContext';

const styles = defineStyles("TabNavigationDivider", (theme: ThemeType) => ({
  full: {
    width: 50,
    borderBottom: theme.palette.border.normal,
    background: `light-dark(transparent,${theme.palette.text.bannerAdOverlay})`,
    marginBottom: 20,
    marginLeft: 16 + (iconWidth + 16) - 2,
    marginTop: 12,
  },
  compressed: {
    marginTop: 8,
    marginBottom: 8,
  },
}));

const TabNavigationDivider = () => {
  const classes = useStyles(styles);
  const { variant } = useTabNavigationMenuContext();

  switch (variant) {
    case 'full':
      return <div className={classes.full} />;
    case 'iconOnly':
      return null;
    case 'compressed':
      return <SimpleDivider className={classes.compressed} />;
  }
};

export default TabNavigationDivider;
