import { useState, type Dispatch, type SetStateAction } from 'react';

/** State that starts over from `initial` when `key` changes, in the render that sees the change. */
export function useStateResetOn<T>(initial: T, key: unknown): [T, Dispatch<SetStateAction<T>>] {
  const [state, setState] = useState(initial);
  const [previousKey, setPreviousKey] = useState(key);
  if (key !== previousKey) {
    setPreviousKey(key);
    setState(initial);
  }
  return [state, setState];
}
