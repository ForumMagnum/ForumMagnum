import React, { useCallback, useState } from 'react'
import { Link } from '../../lib/reactRouterWrapper';
import Button from '@/lib/vendor/@material-ui/core/src/Button';
import Radio from '@/lib/vendor/@material-ui/core/src/Radio';
import classNames from 'classnames';
import FormatDate from "../common/FormatDate";
import UsersName from "../users/UsersName";
import LoadMore from "../common/LoadMore";
import LWTooltip from "../common/LWTooltip";
import ChangeMetricsDisplay from "../tagging/ChangeMetricsDisplay";

const RevisionSelect = ({revisions, getRevisionUrl, onPairSelected, loadMoreProps, count, totalCount}: {
  revisions: Array<RevisionMetadataWithChangeMetrics>,
  getRevisionUrl: (rev: RevisionMetadata) => string,
  onPairSelected: ({before, after}: {before: RevisionMetadata, after: RevisionMetadata}) => void,
  loadMoreProps: any,
  count?: number,
  totalCount?: number
}) => {
  const [beforeRevisionIndex, setBeforeRevisionIndex] = useState(1);
  const [afterRevisionIndex, setAfterRevisionIndex] = useState(0);
  
  const compareRevs = useCallback(() => {
    if (!revisions) return;
    onPairSelected({
      before: revisions[beforeRevisionIndex],
      after: revisions[afterRevisionIndex]
    });
  }, [beforeRevisionIndex, afterRevisionIndex, onPairSelected, revisions]);

  return <React.Fragment>
    <table>
      <tbody>
      {revisions.map((rev,i) => {
        const beforeDisabled = i<=afterRevisionIndex;
        const afterDisabled = i>=beforeRevisionIndex;
        
        return (
          <tr key={rev.version} className="mb-1.5 text-grey-600 type-content-numerals">
            <td>
              <LWTooltip title={<div>Select as the <em>first</em> revision to compare</div>}>
                <Radio
                  className={classNames(
                    "p-1 [&_svg]:text-[18px]",
                    i===beforeRevisionIndex ? "[&_svg]:opacity-100" : "[&_svg]:opacity-40",
                    beforeDisabled && "text-transparent!",
                  )}
                  disabled={beforeDisabled}
                  checked={i===beforeRevisionIndex}
                  onChange={(ev, checked) => {
                    if (checked) {
                      setBeforeRevisionIndex(i);
                    }
                  }}
                />
              </LWTooltip>
            </td>
            <td>
              <LWTooltip title={<div>Select as the <em>second</em> revision to compare</div>}>
                <Radio
                  className={classNames(
                    "p-1 [&_svg]:text-[18px]",
                    i===afterRevisionIndex ? "[&_svg]:opacity-100" : "[&_svg]:opacity-40",
                    afterDisabled && "text-transparent!",
                  )}
                  disabled={afterDisabled}
                  checked={i===afterRevisionIndex}
                  onChange={(ev, checked) => {
                    if (checked) {
                      setAfterRevisionIndex(i);
                    }
                  }}
                />
                </LWTooltip>
            </td>
            <td className="pr-2.5 pl-1 text-normal">
              <UsersName documentId={rev.userId ?? undefined}/>{" "}
            </td>
            <td className="pr-2 whitespace-nowrap">
              <Link to={getRevisionUrl(rev)}>
                <span className="inline-block w-[50px]">v{rev.version}</span>
                <FormatDate format={"MMM Do YYYY z"} date={rev.editedAt}/>{" "}
              </Link>
            </td>
            <td>
              <ChangeMetricsDisplay changeMetrics={rev.changeMetrics}/>
              {" "}
              {rev.commitMessage}
            </td>
          </tr>
        )
      })}
      </tbody>
    </table>
 
    <div><LoadMore {...loadMoreProps} totalCount={totalCount} count={count}/></div>
    <Button className="mt-1.5 mb-3" variant="outlined" onClick={compareRevs} >Compare selected revisions</Button>
  </React.Fragment>
}

export default RevisionSelect;


