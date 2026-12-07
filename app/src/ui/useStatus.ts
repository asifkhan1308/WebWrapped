import { useCallback, useEffect, useState } from 'react';
import type { Message, Status } from '../shared/messages';

export function send<T>(msg: Message): Promise<T> {
  return chrome.runtime.sendMessage(msg);
}

export function useStatus() {
  const [status, setStatus] = useState<Status | null>(null);
  const refresh = useCallback(async () => setStatus(await send<Status>({ type: 'status:get' })), []);
  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 1500);
    return () => clearInterval(id);
  }, [refresh]);
  return { status, refresh };
}

/** Must be called directly from a click handler — Chrome requires a user gesture. */
export function requestPermissions(withTabs: boolean): Promise<boolean> {
  return chrome.permissions.request({ permissions: withTabs ? ['history', 'tabs'] : ['history'] });
}
export function requestTabs(): Promise<boolean> {
  return chrome.permissions.request({ permissions: ['tabs'] });
}
