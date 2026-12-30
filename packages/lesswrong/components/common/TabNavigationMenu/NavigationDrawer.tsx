import React from 'react';
import classNames from 'classnames';
import type { ToCData } from '../../../lib/tableOfContents';
import { Drawer } from '@/components/material-ui/Drawer'
import TableOfContentsList from "../../posts/TableOfContents/TableOfContentsList";
import TabNavigationMenu from "./TabNavigationMenu";
import TabNavigationMenuCompressed from "./TabNavigationMenuCompressed";

const NavigationDrawer = ({open, handleClose, toc}: {
  open: boolean,
  handleOpen: () => void,
  handleClose: () => void,
  toc: ToCData|null,
}) => {
  const showToc = toc && toc.sections

  return <Drawer
    open={open}
    onClose={(event) => handleClose()}
    paperClassName={showToc ? "w-[280px] overflow-hidden! max-md:w-[300px]" : "w-[280px] overflow-y-auto"}
  >
    <div className={classNames("left-0 w-[260px] pb-5", showToc && "max-md:hidden")}>
      <TabNavigationMenu onClickSection={handleClose}/>
    </div>
    {showToc && <React.Fragment>
      <div className="h-full w-[55px] border-r border-grey-alpha/10 bg-grey-100 pt-4 pb-2 text-grey-600 md:hidden">
        <TabNavigationMenuCompressed onClickSection={handleClose}/>
      </div>
      <div className="absolute left-[55px] h-full max-w-[247px] overflow-y-auto py-4 pr-0 pl-4 md:hidden">
        <TableOfContentsList
          tocSections={toc.sections}
          title={null}
          onClickSection={() => handleClose()}
        />
      </div>
    </React.Fragment>}
  </Drawer>
}

export default NavigationDrawer;


