import React, { useCallback, useState } from 'react';
import FormLabel from '@/lib/vendor/@material-ui/core/src/FormLabel';
import classNames from 'classnames';
import SingleTagItem from "./SingleTagItem";
import TagsSearchAutoComplete from "../search/TagsSearchAutoComplete";
import ErrorBoundary from "../common/ErrorBoundary";
import SectionTitle from "../common/SectionTitle";

const TagMultiselect = ({value, label, placeholder, hidePostCount=false, startWithBorder=false, isVotingContext, updateCurrentValues, variant}: {
  value: Array<string>,
  label?: React.ReactNode,
  placeholder?: string,
  hidePostCount?: boolean,
  startWithBorder?: boolean,
  isVotingContext?: boolean,
  updateCurrentValues(values: Array<string>): void,
  variant?: "default" | "grey",
}) => {
  const [focused, setFocused] = useState(startWithBorder)

  const onFocus = useCallback(() => setFocused(true), []);

  const addTag = useCallback((id: string, tag: SearchTag | null) => {
    const ids = [...(tag?.parentTagId ? [tag.parentTagId] : []), id].filter(id => !value.includes(id))
    if (ids.length) {
      const newValue = value.concat(ids)
      updateCurrentValues(newValue)
    }
  }, [value, updateCurrentValues]);

  const removeTag = useCallback((id: string) => {
    if (value.includes(id)) {
      updateCurrentValues(value.filter(tag => tag !== id))
    }
  }, [value, updateCurrentValues]);
  const isGrey = variant === "grey";
  const labelNode = isGrey
    ? <SectionTitle title={label} noTopMargin titleClassName="text-[12px]" />
    : <FormLabel className="mb-2 block text-[10px]">{label}</FormLabel>;

  return (
    <div>
      {label && labelNode}
      <div className={classNames(
        isGrey && "flex min-h-[46px] w-full resize-none flex-wrap gap-0.5 rounded-none border-none bg-panel-login-input p-2 font-sans text-[14px] font-medium text-grey-1000! placeholder:text-grey-600 max-sm:flex-col",
      )}>
        <div className={classNames(isGrey && "contents")}>
          <div className={classNames(isGrey && "contents")}>
            {value.map(tagId => {
              return <SingleTagItem
                key={tagId}
                documentId={tagId}
                onDelete={(_: string) => removeTag(tagId)}
                className={classNames(isGrey && "m-0 h-[30px]")}
              />
            })}
          </div>
        </div>
        <ErrorBoundary>
          <div onClick={onFocus} className={classNames(
            "inline-block w-full max-w-[350px] [&_.SearchAutoComplete-autoComplete_input]:text-[13px] [&_input]:w-full",
            isGrey ? "mt-[3px] mr-0 mb-0 ml-2 [&_input]:text-[14px]!" : "mb-2",
            focused && !isGrey ? "rounded-sm border border-grey-alpha/8 p-[5px] [&_input]:cursor-text" : "[&_input]:cursor-pointer",
          )}>
            <TagsSearchAutoComplete
              clickAction={(id: string, tag: SearchTag | null) => addTag(id, tag)}
              placeholder={placeholder}
              hidePostCount={hidePostCount}
              facetFilters={{wikiOnly: false}}
              isVotingContext={isVotingContext}
            />
          </div>
        </ErrorBoundary>
      </div>
    </div>
  )
}

export default TagMultiselect;


