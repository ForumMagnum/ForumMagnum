import React, { useState, useRef, useEffect } from 'react';
import CheckIcon from '@/lib/vendor/@material-ui/icons/src/Check';
import classNames from 'classnames';

interface SeeLessFeedbackProps {
  onUndo: () => void;
  onFeedbackChange: (feedback: FeedbackOptions) => void;
}

export interface FeedbackOptions {
  author: boolean;
  topic: boolean;
  contentType: boolean;
  repetitive: boolean;
  other: boolean;
  text?: string;
}

const SeeLessFeedback = ({ onUndo, onFeedbackChange }: SeeLessFeedbackProps) => {
  const [feedback, setFeedback] = useState<FeedbackOptions>({
    author: false,
    topic: false,
    contentType: false,
    repetitive: false,
    other: false,
    text: '',
  });
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const debouncedOnChange = (newFeedback: FeedbackOptions) => {
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }
    
    debounceTimeoutRef.current = setTimeout(() => {
      onFeedbackChange(newFeedback);
    }, 500); // 500ms debounce for text input
  };

  const handleToggle = (option: keyof Omit<FeedbackOptions, 'text'>) => {
    const newFeedback = {
      ...feedback,
      [option]: !feedback[option],
    };
    setFeedback(newFeedback);
    onFeedbackChange(newFeedback);
  };

  const handleTextChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newFeedback = {
      ...feedback,
      text: event.target.value,
    };
    setFeedback(newFeedback);
    debouncedOnChange(newFeedback); // Debounced for text
  };

  useEffect(() => {
    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
    };
  }, []);

  const options: Array<{ key: keyof Omit<FeedbackOptions, 'text'>; label: string }> = [
    { key: 'author', label: 'See less from this author' },
    { key: 'topic', label: 'See less of this topic' },
    { key: 'contentType', label: 'See less of this content type' },
    { key: 'repetitive', label: 'Too repetitive' },
    { key: 'other', label: 'Other reason' },
  ];

  return (
    <div className="mx-auto my-0 max-w-[500px]">
      <div className="flex flex-col items-center gap-3">
        <div className="flex flex-wrap items-center justify-center">
          <span className="text-center text-[14px] text-normal">
            You've requested to see less like this
          </span>
          <button className="cursor-pointer bg-transparent px-1.5 py-1 font-sans text-[14px] text-normal opacity-70 hover:opacity-100" onClick={onUndo}>
            (undo)
          </button>
        </div>
        
        <div className="flex w-full max-w-[250px] flex-col">
          {options.map(({ key, label }) => (
            <div
              key={key}
              className="flex cursor-pointer items-center gap-2 px-3 py-1 transition-all duration-200 hover:bg-panel-hover-highlight-grey"
              onClick={() => handleToggle(key)}
            >
              <div className={classNames(
                "flex size-[18px] items-center justify-center rounded-sm border-2 transition-all duration-200",
                feedback[key] ? "border-primary-main bg-primary-main text-always-white" : "border-grey-alpha/50",
              )}>
                {feedback[key] && <CheckIcon style={{ fontSize: 14 }} />}
              </div>
              <span className="text-[12px] text-normal">{label}</span>
            </div>
          ))}
        </div>

        <div className="w-full">
          <textarea
            className="min-h-[50px] w-full resize-y rounded-[4px] border border-grey-alpha/50 bg-panel-default px-3 py-2 font-sans text-[12px] text-normal placeholder:text-grey-600 focus:border-primary-main focus:outline-none"
            placeholder="Tell us more (autosaved)"
            value={feedback.text || ''}
            onChange={handleTextChange}
            maxLength={500}
          />
        </div>

        <div className="w-[250px] text-center text-[12px] text-dim italic">
          Note: Effects of "see less" might not be immediate as we are still developing the algorithm.
        </div>
      </div>
    </div>
  );
};

export default SeeLessFeedback; 
