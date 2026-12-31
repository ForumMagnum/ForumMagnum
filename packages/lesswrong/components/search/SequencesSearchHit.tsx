import SearchHighlight from "./SearchHighlight";
import React from 'react';
import { Link } from '../../lib/reactRouterWrapper';
import LocalLibraryIcon from '@/lib/vendor/@material-ui/icons/src/LocalLibrary';
import { Snippet } from 'react-instantsearch-dom';
import { SearchHitComponentProps } from './types';
import FormatDate from "../common/FormatDate";
import LWTooltip from "../common/LWTooltip";
import MetaInfo from "../common/MetaInfo";

const SequencesSearchHit = ({hit, clickAction, showIcon=false}: SearchHitComponentProps) => {
  const sequence: SearchSequence = hit;
  const showSnippet = hit._snippetResult?.plaintextDescription?.matchLevel !== "none"

  return <div className="flex items-center px-2.5 py-2">
      {showIcon && <LWTooltip title="Sequence">
        <LocalLibraryIcon className="mr-3 ml-1 w-5 text-grey-500"/>
      </LWTooltip>}
      <Link to={"/sequences/" + sequence._id} onClick={() => clickAction(sequence._id)}>
        <div className="sequences-item-body ">
          <div className="mr-2 inline type-post text-[1.25rem] no-underline type-small-caps [&_a]:hover:text-inherit">
            <SearchHighlight hit={hit} attribute="title">{sequence.title}</SearchHighlight>
          </div>
          <div className="inline-block text-dim [&_div]:mr-[5px] [&_div]:inline-block">
            <MetaInfo><SearchHighlight hit={hit} attribute="authorDisplayName">{sequence.authorDisplayName}</SearchHighlight></MetaInfo>
            <MetaInfo className="sequences-item-created-date">
              <FormatDate date={sequence.createdAt}/>
            </MetaInfo>
          </div>
        </div>
        {showSnippet && <div className="mt-1 type-post leading-[1.3rem] wrap-anywhere">
          <Snippet attribute="plaintextDescription" hit={sequence} tagName="mark" />
        </div>}
      </Link>
  </div>
}

export default SequencesSearchHit


