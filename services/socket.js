// services/socket.js
import { io } from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

/**
 * Base URL for the Socket.IO server.
 *
 * IMPORTANT: this must point at the API host WITHOUT the /api suffix.
 * api.js uses https://.../api — Socket.IO lives at the root.
 */
const getSocketBaseURL = () => {
  // Read from the same env var api.js should use (see Phase 0.75 fix),
  // falling back to the same hardcoded host for now.
  const apiBase =
    process.env.EXPO_PUBLIC_API_URL ||
    'https://store-management-server-j1us.onrender.com/api';

  return apiBase.replace(/\/api\/?$/, '');
};

class SocketService {
  constructor() {
    this.socket = null;
    this.isConnectedFlag = false;
    this.eventHandlers = new Map();
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
  }

  isConnected() {
    return this.isConnectedFlag && this.socket?.connected;
  }

  async connect() {
    if (this.socket?.connected) return;

    const token = await AsyncStorage.getItem('accessToken');
    if (!token) {
      console.warn('[SocketService] No access token — skipping connection');
      return;
    }

    const userStr = await AsyncStorage.getItem('user');
    let storeId = null;
    try {
      const user = userStr ? JSON.parse(userStr) : null;
      storeId = user?.currentStoreId?._id || user?.currentStoreId || user?.storeId?._id || user?.storeId || null;
    } catch (e) {
      // ignore — storeId stays null
    }

    const baseURL = getSocketBaseURL();

    this.socket = io(baseURL, {
      transports: ['websocket'],
      auth: { token, storeId },
      extraHeaders: {
        Authorization: `Bearer ${token}`,
        ...(storeId ? { 'X-Store-Id': String(storeId) } : {}),
      },
      reconnection: true,
      reconnectionAttempts: this.maxReconnectAttempts,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
    });

    this.socket.on('connect', () => {
      this.isConnectedFlag = true;
      this.reconnectAttempts = 0;
      console.log('[SocketService] Connected:', this.socket.id);
      // Join the store room (server-side handler)
      if (storeId) {
        this.socket.emit('join-store', String(storeId));
      }
    });

    this.socket.on('disconnect', (reason) => {
      this.isConnectedFlag = false;
      console.log('[SocketService] Disconnected:', reason);
    });

    this.socket.on('connect_error', (error) => {
      this.reconnectAttempts += 1;
      console.warn('[SocketService] Connection error:', error.message);
    });

    // Re-register any handlers added before connect()
    for (const [event, callbacks] of this.eventHandlers) {
      for (const cb of callbacks) {
        this.socket.on(event, cb);
      }
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnectedFlag = false;
    }
  }

  emit(event, data) {
    if (!this.socket?.connected) {
      console.warn('[SocketService] Cannot emit — not connected:', event);
      return false;
    }
    this.socket.emit(event, data);
    return true;
  }

  on(event, callback) {
    // Record the handler for re-registration on reconnect
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, new Set());
    }
    this.eventHandlers.get(event).add(callback);

    if (this.socket) {
      this.socket.on(event, callback);
    }
  }

  off(event, callback) {
    if (this.eventHandlers.has(event)) {
      this.eventHandlers.get(event).delete(callback);
    }
    if (this.socket) {
      if (callback) {
        this.socket.off(event, callback);
      } else {
        this.socket.off(event);
      }
    }
  }
}

export default new SocketService();