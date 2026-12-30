import React from 'react';
import TagsChecklist from "./TagsChecklist";
import Loading from "../vulcan-core/Loading";
import { useCoreTags } from './useCoreTags';

const CoreTagsChecklist = ({onTagSelected, existingTagIds=[]}: {
  onTagSelected?: (tag: {tagId: string, tagName: string}, existingTagIds: Array<string>) => void,
  existingTagIds?: Array<string|undefined>
}) => {
  const { data, loading } = useCoreTags();

  const results = data?.tags?.results;
  if (loading) return <Loading/>
  if (!results) return null
  
  return <TagsChecklist tags={results} onTagSelected={onTagSelected} selectedTagIds={existingTagIds}/>
}


export default CoreTagsChecklist;


