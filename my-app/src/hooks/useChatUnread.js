import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

export default function useChatUnread(token) {
  const [unread, setUnread] = useState({});
  useEffect(() => {
    if (!token) return;
    const socket = io(import.meta.env.VITE_API_URL || window.location.origin, { auth: { token } });
    let pending = false;
    let refreshRequested = false;

    function refresh() {
      if (!socket.connected) return;
      if (pending) {
        refreshRequested = true;
        return;
      }
      pending = true;
      socket.timeout(8000).emit('chat unread', (timeout, result) => {
        pending = false;
        if (!timeout && result?.counts && socket.connected) setUnread(result.counts);
        if (refreshRequested) {
          refreshRequested = false;
          refresh();
        }
      });
    }

    socket.on('connect', refresh);
    socket.on('chat unread changed', refresh);
    return () => socket.disconnect();
  }, [token]);
  return unread;
}
