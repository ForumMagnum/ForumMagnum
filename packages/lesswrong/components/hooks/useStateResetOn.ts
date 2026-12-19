import { useState, type Dispatch, type SetStateAction } from 'react';

export function useStateResetOn<T>(initial: T, key: unknown): [T, Dispatch<SetStateAction<T>>] {
  const [state, setState] = useState(initial);
  const [previousKey, setPreviousKey] = useState(key);
  if (key !== previousKey) {
    setPreviousKey(key);
    setState(initial);
  }
  return [state, setState];
}
