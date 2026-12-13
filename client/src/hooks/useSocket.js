import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

let socketInstance = null;

export function getSocket() {
  if (!socketInstance) {
    socketInstance = io('http://localhost:5000', { autoConnect: false });
  }
  return socketInstance;
}

export function useSocket(events) {
  const socket = getSocket();
  const eventsRef = useRef(events);
  eventsRef.current = events;

  useEffect(() => {
    socket.connect();
    const handlers = eventsRef.current;
    Object.entries(handlers).forEach(([ev, fn]) => socket.on(ev, fn));
    return () => {
      Object.keys(handlers).forEach(ev => socket.off(ev));
    };
  }, [socket]);

  return socket;
}
