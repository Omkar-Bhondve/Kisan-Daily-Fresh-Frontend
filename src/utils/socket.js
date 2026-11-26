/**
 * Singleton Socket.IO client for real-time return/order updates.
 *
 * Design decisions:
 *  - Lazy connect: socket is created only when connect() is called (after auth).
 *  - Auth token is injected at connect-time via socket.auth so the server can
 *    validate the session on the handshake.
 *  - Auto-reconnect is handled by Socket.IO internally (reconnectionAttempts: 5).
 *  - The module exports a stable `socket` ref and helpers so consumers never
 *    need to import socket.io-client directly.
 *  - If socket.io-client is not installed the module degrades gracefully —
 *    all exported helpers become no-ops so the rest of the app keeps working.
 */

import { getCookie } from './cookies';

const SOCKET_URL =
  process.env.REACT_APP_SOCKET_URL ||
  process.env.REACT_APP_API_URL ||
  'https://kisandailyfresh.in';

let _socket = null;
let _io = null;

// Lazy-load socket.io-client so the bundle doesn't break if it isn't installed.
const loadIo = async () => {
  if (_io) return _io;
  try {
    const mod = await import('socket.io-client');
    _io = mod.default ?? mod.io ?? mod;
    return _io;
  } catch {
    return null;
  }
};

/**
 * Connect (or return the existing connected socket).
 * Safe to call multiple times — returns the same instance.
 */
export const connectSocket = async () => {
  if (_socket?.connected) return _socket;

  const io = await loadIo();
  if (!io) return null;

  const token = getCookie('authToken');
  if (!token) return null; // Don't open a socket for unauthenticated users

  if (_socket) {
    // Re-use existing instance but refresh the auth token before reconnecting
    _socket.auth = { token };
    _socket.connect();
    return _socket;
  }

  _socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnectionAttempts: 5,
    reconnectionDelay: 2000,
    timeout: 10000,
    autoConnect: true,
  });

  _socket.on('connect_error', (err) => {
    // Silently swallow — real-time is a progressive enhancement, not critical
    if (process.env.NODE_ENV === 'development') {
      console.warn('[socket] connect_error:', err.message);
    }
  });

  return _socket;
};

/** Disconnect and destroy the socket instance. Call on logout. */
export const disconnectSocket = () => {
  if (_socket) {
    _socket.disconnect();
    _socket = null;
  }
};

/** Returns the current socket instance (may be null if not yet connected). */
export const getSocket = () => _socket;

/**
 * Subscribe to a socket event.
 * Returns an unsubscribe function — use it in useEffect cleanup.
 *
 * Usage:
 *   useEffect(() => onSocket('return_status_changed', handler), []);
 */
export const onSocket = (event, handler) => {
  if (!_socket) return () => {};
  _socket.on(event, handler);
  return () => _socket?.off(event, handler);
};
