// hooks/useRealtimeSync.js
// Reusable debounced Socket.IO subscription hook for real-time screen reconciliation.
import { useEffect, useRef } from 'react';
import socketService from '../services/socket';

export function useRealtimeSync(events = [], onSync, debounceMs = 400) {
  const callbackRef = useRef(onSync);
  callbackRef.current = onSync;

  useEffect(() => {
    if (!Array.isArray(events) || events.length === 0) return undefined;
    let timer = null;

    const handler = (payload) => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        try {
          callbackRef.current?.(payload);
        } catch {}
      }, debounceMs);
    };

    events.forEach((ev) => socketService.on(ev, handler));
    return () => {
      if (timer) clearTimeout(timer);
      events.forEach((ev) => socketService.off(ev, handler));
    };
  }, [events.join(','), debounceMs]);
}

export default useRealtimeSync;
