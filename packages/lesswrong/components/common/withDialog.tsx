import React, { useMemo, useCallback, useEffect, useState } from 'react';
import { useTracking } from '../../lib/analyticsEvents';
import { useOnNavigate } from '../hooks/useOnNavigate';
import { useStabilizedCallback } from '../hooks/useDebouncedCallback';
import { useMessages } from './withMessages';
import ErrorBoundary from './ErrorBoundary';

export type DialogContentsFn = (args: {onClose: () => void}) => React.ReactNode

export interface OpenDialogContextType {
  openDialog: ({name, contents, closeOnNavigate}: {
    name: string
    contents: DialogContentsFn
    closeOnNavigate?: boolean,
  }) => void,
  closeDialog: () => void,
  /** Counts a dialog not opened with openDialog as open until the returned function is called. */
  registerOpenDialog: () => () => void,
}
export const OpenDialogContext = React.createContext<OpenDialogContextType|null>(null);
const IsDialogOpenContext = React.createContext<boolean|null>(null);


export const DialogManager = ({children}: {
  children: React.ReactNode,
}) => {
  const [dialogName, setDialogName] = useState<string|null>(null);
  const [dialogContents, setDialogContents] = useState<DialogContentsFn|null>(null);
  const [closeOnNavigate, setCloseOnNavigate] = useState<boolean>(false);
  const [otherOpenDialogs, setOtherOpenDialogs] = useState(0);
  const {captureEvent} = useTracking();
  const {flash} = useMessages();
  
  const closeDialog = useStabilizedCallback<void, void>(() => {
    captureEvent("dialogBox", {open: false, dialogName})
    setDialogName(null);
    setDialogContents(null);
  });

  const registerOpenDialog = useCallback(() => {
    setOtherOpenDialogs(count => count + 1);
    return () => setOtherOpenDialogs(count => count - 1);
  }, []);
  
  const providedContext = useMemo((): OpenDialogContextType => ({
    openDialog: ({name, contents, closeOnNavigate}) => {
      captureEvent("dialogBox", {open: true, dialogName: name})
      setDialogName(name);
      setDialogContents(() => contents);
      setCloseOnNavigate(closeOnNavigate || false)
    },
    closeDialog: closeDialog,
    registerOpenDialog,
  }), [captureEvent, closeDialog, registerOpenDialog]);
  
  useOnNavigate(() => {
    if (closeOnNavigate) closeDialog()
  })

  const onDialogError = useCallback(() => {
    closeDialog();
    flash("Something went wrong opening this dialog. Check your internet connection and try again.");
  }, [closeDialog, flash]);

  return (
    <OpenDialogContext.Provider value={providedContext}>
      <IsDialogOpenContext.Provider value={dialogName !== null || otherOpenDialogs > 0}>
        {children}
        {dialogContents && <ErrorBoundary hideMessage onError={onDialogError}>
          <span>
            {dialogContents({onClose: closeDialog})}
          </span>
        </ErrorBoundary>}
      </IsDialogOpenContext.Provider>
    </OpenDialogContext.Provider>
  );
}

export const useDialog = (): OpenDialogContextType => {
  const result = React.useContext(OpenDialogContext);
  if (!result) throw new Error("useDialog called but not a descendent of DialogManagerComponent");
  return result;
}

export const useIsDialogOpen = (): boolean => {
  const result = React.useContext(IsDialogOpenContext);
  if (result === null) throw new Error("useIsDialogOpen called but not a descendent of DialogManager");
  return result;
}

export const useCountAsOpenDialog = (open: boolean) => {
  const { registerOpenDialog } = useDialog();
  useEffect(() => {
    if (open) return registerOpenDialog();
  }, [open, registerOpenDialog]);
}
