import React from 'react';
import type { ToCAnswer } from '../../../lib/tableOfContents';
import LWTooltip from "../../common/LWTooltip";
import FormatDate from "../../common/FormatDate";

const AnswerTocRow = ({answer}: {
  answer: ToCAnswer,
}) => {
  const tooltip = <div>
    <div className="mb-4 flex justify-between italic">
      <div>
        { answer.baseScore } karma ({answer.voteCount} votes)
      </div>
      <div>
        Posted <FormatDate date={answer.postedAt} tooltip={false} /> ago
      </div>
    </div>
    <div dangerouslySetInnerHTML={{__html:answer.highlight}} className="wrap-anywhere" />
  </div>

  return <div>
    <LWTooltip title={tooltip} placement="right-start">
      <span className="-ml-2 flex">
        <span className="mt-px mr-2 inline-block w-4 text-center">
          {answer.baseScore}
        </span>
        <span className="my-0 w-[calc(100%_-_20px)]">
          <div className="mb-1">{answer.author}</div>
          <div>
            { answer.shortHighlight }
          </div>
        </span>
      </span>
    </LWTooltip>
  </div>
}

export default AnswerTocRow


