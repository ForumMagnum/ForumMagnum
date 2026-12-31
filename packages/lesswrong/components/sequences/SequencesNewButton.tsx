import React from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import LibraryAddIcon from '@/lib/vendor/@material-ui/icons/src/LibraryAdd';
import SectionButton from "../common/SectionButton";

export const SequencesNewButton = () => {
  return  <Link to={"/sequencesnew"}> 
    <SectionButton>
      <LibraryAddIcon />
      Create New Sequence
    </SectionButton>
  </Link>
}

export default SequencesNewButton;


