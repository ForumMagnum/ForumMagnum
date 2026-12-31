import React, { useEffect } from 'react';
import { editorTypeToDisplayMap, EditorContents, EditorChangeEvent, type LegacyEditorTypeString } from './Editor';
import { useConvertDocument } from './useConvertDocument';
import Loading from "../vulcan-core/Loading";
import { Typography } from "../common/Typography";

const LastEditedInWarning = ({autoConvert, initialType, currentType, defaultType, value, setValue}: {
  autoConvert: boolean,
  initialType: LegacyEditorTypeString,
  currentType: LegacyEditorTypeString,
  defaultType: LegacyEditorTypeString,
  value: EditorContents,
  setValue: (change: EditorChangeEvent) => void,
}) => {
  const {convertDocument, loading, error} = useConvertDocument({
    onCompleted: (result: EditorContents) => {
      setValue({
        contents: result,
        autosave: false,
      });
    }
  });
  
  useEffect(() => {
    if (autoConvert) {
      setTimeout(() => {
        convertDocument(value, 'lexical');
      }, 0);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoConvert]);
  
  return <div>
    {loading && <Loading/>}
    <Typography variant="body2" className="text-error-main">
      This document was last saved in {editorTypeToDisplayMap[initialType].name} format.{' '}
      {autoConvert
        ? <>Converting...</>
        : <>Showing the {editorTypeToDisplayMap[currentType].name} editor.</>
      }
      {!autoConvert && <>
        <a
          className="text-primary-main"
          onClick={() => {
            convertDocument(value, 'lexical');
          }}
        >
          Click here
        </a>
        {' '}to switch to the {editorTypeToDisplayMap['lexical'].name} editor (the default editor).
      </>}
    </Typography>
    <br/>
  </div>
}

export default LastEditedInWarning;


