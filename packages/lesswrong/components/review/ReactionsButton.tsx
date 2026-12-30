import React, { useState } from 'react';
import type { SyntheticReviewVote } from './ReviewVotingPage';
import classNames from 'classnames';
import Input from '@/lib/vendor/@material-ui/core/src/Input';
import InputAdornment from '@/lib/vendor/@material-ui/core/src/InputAdornment';
import IconButton from '@/lib/vendor/@material-ui/core/src/IconButton';
import CheckIcon from '@/lib/vendor/@material-ui/icons/src/Check';

const ReactionsButton = ({postId, vote, votes, reaction, freeEntry}: {postId: string, vote: any, votes: SyntheticReviewVote[], reaction: string, freeEntry: boolean}) => {
  const voteForCurrentPost = votes.find(vote => vote.postId === postId)
  // TODO: This component is unused, except in ReviewVotingPage2019. Cast to any
  // here is a way to make a minimally invasive fix.
  const currentReactions = (voteForCurrentPost as any)?.reactions || []
  const [freeEntryText, setFreeEntryText] = useState("")
  const [textFieldOpen, setTextFieldOpen] = useState(false)
  const createClickHandler = (postId: string, reactions: string[], score: number | undefined) => {
    if (freeEntry) {
      return () => {
        setTextFieldOpen(true)
      }
    } else {
      return () => {
        vote({postId, reactions, previousValue: score})
      }
    }
  }

  const submitFreeEntryText = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (freeEntryText.length > 0) {
      vote({postId, reactions: [...currentReactions, freeEntryText], previousValue: voteForCurrentPost?.score})
    }
    setTextFieldOpen(false)
    setFreeEntryText("")
  }
  
  const handleEnter = (e: React.KeyboardEvent) => {
    if (e.keyCode === 13) {
      void submitFreeEntryText(e)
    }
  }

  return <span 
    className={classNames(
      "mx-1 mb-1 inline-block cursor-pointer rounded-sm border border-[light-dark(rgba(72,94,144,0.16),rgba(255,255,255,.2))] px-2 type-comment",
      textFieldOpen ? "py-0 pr-0 pl-1" : "py-[5px]",
      currentReactions.includes(reaction) ? "bg-primary-dark text-inverted-background-text hover:bg-primary-main" : "bg-panel-default hover:bg-grey-140",
    )}
    onClick={createClickHandler(
      postId,
      currentReactions.includes(reaction)
        ? currentReactions.filter((r: string) => r !== reaction)
        : [...currentReactions, reaction],
      voteForCurrentPost?.score
    )}
  >
    {textFieldOpen ? <Input
      placeholder={reaction}
      value={freeEntryText}
      onChange={(event) => {
        setFreeEntryText(event.target.value)
      }}
      disableUnderline={true}
      onKeyDown={handleEnter}
      onBlur={e => submitFreeEntryText(e)}
      
      endAdornment={
        <InputAdornment position="end">
          <IconButton
            aria-label="Toggle password visibility"
            onClick={submitFreeEntryText}
          >
            <CheckIcon />
          </IconButton>
        </InputAdornment>
      }
      autoFocus
    /> : <span>{reaction}</span>}
  </span>
}

export default ReactionsButton;


