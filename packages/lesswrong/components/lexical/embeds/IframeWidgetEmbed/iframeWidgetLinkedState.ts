import { createContext, useCallback, useContext, useEffect, useState, type RefObject } from 'react';

const STATE_MESSAGE_TYPE = 'iframe-widget-state';
const SET_STATE_MESSAGE_TYPE = 'iframe-widget-state-set';
const RESERVED_KEY_PREFIX = 'lw.';
const MAX_STATE_SIZE = 256 * 1024;
const CONTENDED_WRITE_WINDOW_MS = 1000;

interface LinkedStateMember {
  iframeRef: RefObject<HTMLIFrameElement|null>,
  foreignUpdateTimes: Map<string, number>,
}

/**
 * The state shared by the iframe widgets of one document. Values are held as
 * JSON strings, which restricts them to plain data and makes them cheap to
 * compare and to measure.
 */
export interface IframeWidgetLinkedStateGroup {
  values: Map<string, string>,
  members: Set<LinkedStateMember>,
}

export function createIframeWidgetLinkedStateGroup(): IframeWidgetLinkedStateGroup {
  return { values: new Map(), members: new Set() };
}

export const IframeWidgetLinkedStateContext = createContext<IframeWidgetLinkedStateGroup|null>(null);

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function serializeWrittenValue(key: string, value: unknown): string {
  if (key.startsWith(RESERVED_KEY_PREFIX)) {
    throw new Error(`keys starting with "${RESERVED_KEY_PREFIX}" are reserved`);
  }
  if (value === undefined) {
    throw new Error(`the value of "${key}" is undefined`);
  }
  return JSON.stringify(value);
}

function getStateSize(values: Map<string, string>): number {
  return Array.from(values).reduce((size, [key, json]) => size + key.length + json.length, 0);
}

function getChangedValues(currentValues: Map<string, string>, writtenValues: unknown): Map<string, string> {
  if (!isRecord(writtenValues)) {
    throw new Error('"values" must be an object');
  }
  const serializedValues = Object.entries(writtenValues)
    .map(([key, value]): [string, string] => [key, serializeWrittenValue(key, value)]);
  const changedValues = new Map(serializedValues.filter(([key, json]) => currentValues.get(key) !== json));
  if (getStateSize(new Map([...currentValues, ...changedValues])) > MAX_STATE_SIZE) {
    throw new Error(`linked state is limited to ${MAX_STATE_SIZE} characters of JSON`);
  }
  return changedValues;
}

function postValues(members: LinkedStateMember[], values: Map<string, string>) {
  const message = {
    type: STATE_MESSAGE_TYPE,
    values: Object.fromEntries(Array.from(values, ([key, json]) => [key, JSON.parse(json)])),
  };
  for (const member of members) {
    member.iframeRef.current?.contentWindow?.postMessage(message, '*');
  }
}

function sendForeignValues(members: LinkedStateMember[], values: Map<string, string>, now: number) {
  const updateTimes = Array.from(values.keys(), (key): [string, number] => [key, now]);
  for (const member of members) {
    member.foreignUpdateTimes = new Map([...member.foreignUpdateTimes, ...updateTimes]);
  }
  postValues(members, values);
}

function sendCurrentValues(group: IframeWidgetLinkedStateGroup, member: LinkedStateMember) {
  sendForeignValues([member], group.values, performance.now());
}

/**
 * A widget applies its own writes locally and isn't normally sent them back,
 * because an echo that arrives late would fight a control the user is still
 * dragging. But if a foreign value for the same key (one the widget didn't
 * write itself) was still on its way to the writer when it wrote, the writer
 * ends up showing that older value. We can't see what a widget has received,
 * so a write to a key that the writer was sent a foreign value for within the
 * last second is treated as contended, and is sent back to the writer.
 */
function getContendedValues(writer: LinkedStateMember, changedValues: Map<string, string>, now: number): Map<string, string> {
  return new Map(Array.from(changedValues).filter(([key]) => {
    const foreignUpdateTime = writer.foreignUpdateTimes.get(key);
    return foreignUpdateTime !== undefined && now - foreignUpdateTime < CONTENDED_WRITE_WINDOW_MS;
  }));
}

function writeValues(group: IframeWidgetLinkedStateGroup, writer: LinkedStateMember, changedValues: Map<string, string>) {
  if (changedValues.size === 0) {
    return;
  }
  const now = performance.now();
  const contendedValues = getContendedValues(writer, changedValues, now);
  const otherMembers = Array.from(group.members).filter(member => member !== writer);

  group.values = new Map([...group.values, ...changedValues]);
  sendForeignValues(otherMembers, changedValues, now);
  if (contendedValues.size > 0) {
    postValues([writer], contendedValues);
  }
}

function handleMessage(group: IframeWidgetLinkedStateGroup, member: LinkedStateMember, event: MessageEvent) {
  if (event.source !== member.iframeRef.current?.contentWindow) {
    return;
  }
  if (event.data?.type !== SET_STATE_MESSAGE_TYPE) {
    return;
  }
  let changedValues: Map<string, string>;
  try {
    changedValues = getChangedValues(group.values, event.data.values);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.warn('Ignored a linked-state write from an iframe widget:', error);
    return;
  }
  writeValues(group, member, changedValues);
}

/**
 * Links an iframe widget's state with that of the other widgets in the same
 * document. Returns a function that sends the widget the current state, which
 * the caller must call from the iframe's onLoad.
 *
 * The state is sent both on mount and on load because neither covers every
 * case. On a server-rendered page the widget has usually finished loading
 * before this mounts, so there is no later load event. On a client-rendered
 * one, or when the widget's document is replaced, the document that should
 * receive the state doesn't exist yet at mount.
 */
export function useIframeWidgetLinkedState(iframeRef: RefObject<HTMLIFrameElement|null>): () => void {
  const group = useContext(IframeWidgetLinkedStateContext);
  if (!group) {
    throw new Error('useIframeWidgetLinkedState used outside of an IframeWidgetLinkedStateContext');
  }
  const [member] = useState<LinkedStateMember>(() => ({ iframeRef, foreignUpdateTimes: new Map() }));

  useEffect(() => {
    const onMessage = (event: MessageEvent) => handleMessage(group, member, event);
    group.members.add(member);
    window.addEventListener('message', onMessage);
    sendCurrentValues(group, member);
    return () => {
      window.removeEventListener('message', onMessage);
      group.members.delete(member);
    };
  }, [group, member]);

  return useCallback(() => sendCurrentValues(group, member), [group, member]);
}
