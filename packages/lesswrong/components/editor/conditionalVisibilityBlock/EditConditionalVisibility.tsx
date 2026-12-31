import React, { useState } from 'react';
import { ConditionalVisibilityMode, conditionalVisibilityModes, ConditionalVisibilitySettings, EditConditionalVisibilityProps } from './conditionalVisibility';
import Checkbox from '@/lib/vendor/@material-ui/core/src/Checkbox';
import Input from '@/lib/vendor/@material-ui/core/src/Input';
import Select from '@/lib/vendor/@material-ui/core/src/Select';
import { MenuItem } from "../../common/Menus";

export const EditConditionalVisibility = ({initialState, setDocumentState}: EditConditionalVisibilityProps) => {
  const [state,setState] = useState(initialState);
  const changeValue = (newState: ConditionalVisibilitySettings) => {
    setDocumentState(newState);
    setState(newState);
  }
  const mode = conditionalVisibilityModes[state.type];
  return <div
    className="mb-1" contentEditable={false}
    data-cke-ignore-events={true}
  >
    <Select
      value={state.type}
      onChange={(e) => {
        changeValue(conditionalVisibilityModes[e.target.value as ConditionalVisibilityMode].settings);
      }}
    >
      {Object.keys(conditionalVisibilityModes).map((mode: ConditionalVisibilityMode) => <MenuItem
        key={mode}
        value={mode}
      >
        {conditionalVisibilityModes[mode]?.label}
      </MenuItem>)}
    </Select>
    
    {(state.type==="knowsRequisite" || state.type==="wantsRequisite" || state.type==="ifPathBeforeOrAfter") && <>
      <Checkbox
        className="ml-2 p-0"
        checked={state.inverted}
        onChange={ev => changeValue({...state, inverted: !state.inverted})}
      />
      <span className="type-comment text-[14px]">{" Not"}</span>
    </>}
    {state.type==="ifPathBeforeOrAfter" && <>
      <Select
        value={state.order}
        onChange={(e) => {
          changeValue({...state, order: e.target.value as "after"|"before"});
        }}
      >
        <MenuItem value="after">After</MenuItem>
        <MenuItem value="before">Before</MenuItem>
      </Select>
    </>}
    {(state.type==="knowsRequisite" || state.type==="wantsRequisite" || state.type==="ifPathBeforeOrAfter") &&
      <Input
        className="ml-4"
        value={state.otherPage}
        placeholder="Page slug or ID"
        onChange={ev => {
          changeValue({...state, otherPage: ev.target.value});
        }}
      />
    }
  </div>
}

export default EditConditionalVisibility;


