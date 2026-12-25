// services/socket.js
// Singleton Socket.IO client with business/store room lifecycle, AppState foreground reconnect,
// token refresh, clean logout teardown, and deduplicated event listeners.
import { io } from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';

const PROD_API_URL = 'https://storler-server.onrender.com/api';

const isLocalOrPrivateHttpUrl = (url) =>
  /^http:\/\/(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(
    String(url || '').trim(),
  );

const getSocketBaseURL = () => {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL?.trim();
  const apiBase =
    fromEnv && (__DEV__ || !isLocalOrPrivateHttpUrl(fromEnv))
      ? fromEnv
      : PROD_API_URL;
  return apiBase.replace(/\/api\/?$/, '');
};

class SocketService {
  constructor() {
    this.socket = null;
    this.isConnectedFlag = false;
    this.eventHandlers = new Map();
    this.activeBusinessId = null;
    this.activeStoreId = null;
    this.appStateSub = null;
  }

  isConnected() {
    return Boolean(this.isConnectedFlag && this.socket?.connected);
  }

  _joinAuthorizedRooms() {
    if (!this.socket?.connected) return;
    if (this.activeBusinessId) {
      this.socket.emit('join-business', String(this.activeBusinessId));
    }
    if (this.activeStoreId) {
      this.socket.emit('join-store', String(this.activeStoreId));
    }
  }

  _ensureAppStateListener() {
    if (this.appStateSub) return;
    this.appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && this.socket && !this.socket.connected) {
        this.socket.connect();
      }
    });
  }

  async connect({ businessId = null, storeId = null } = {}) {
    if (businessId) this.activeBusinessId = String(businessId);
    if (storeId) this.activeStoreId = String(storeId);

    if (this.socket?.connected) {
      this._joinAuthorizedRooms();
      return;
    }

    const token = await AsyncStorage.getItem('accessToken');
    if (!token) return;

    if (!this.activeBusinessId || !this.activeStoreId) {
      try {
        const [bizRaw, storeRaw, userRaw] = await Promise.all([
          AsyncStorage.getItem('activeBusiness'),
          AsyncStorage.getItem('currentStore'),
          AsyncStorage.getItem('user'),
        ]);
        const biz = bizRaw ? JSON.parse(bizRaw) : null;
        const st = storeRaw ? JSON.parse(storeRaw) : null;
        const user = userRaw ? JSON.parse(userRaw) : null;
        if (!this.activeBusinessId) {
          this.activeBusinessId = biz?._id || user?.currentBusinessId || null;
        }
        if (!this.activeStoreId) {
          this.activeStoreId = st?._id || user?.currentStoreId?._id || user?.currentStoreId || user?.storeId?._id || user?.storeId || null;
        }
      } catch {}
    }

    const baseURL = getSocketBaseURL();
    this._ensureAppStateListener();

    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }

    this.socket = io(baseURL, {
      transports: ['websocket'],
      auth: (cb) => {
        AsyncStorage.getItem('accessToken')
          .then((freshToken) => cb({ token: freshToken || token }))
          .catch(() => cb({ token }));
      },
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1500,
      reconnectionDelayMax: 15000,
      timeout: 20000,
    });

    this.socket.on('connect', () => {
      this.isConnectedFlag = true;
      this._joinAuthorizedRooms();
    });

    this.socket.on('disconnect', () => {
      this.isConnectedFlag = false;
    });

    this.socket.on('connect_error', (error) => {
      if (__DEV__) console.warn('[SocketService] Connection error:', error.message);
    });

    // Re-attach registered listeners cleanly (no duplicates)
    for (const [event, callbacks] of this.eventHandlers) {
      for (const cb of callbacks) {
        this.socket.on(event, cb);
      }
    }
  }

  switchContext({ businessId = null, storeId = null } = {}) {
    this.activeBusinessId = businessId ? String(businessId) : null;
    this.activeStoreId = storeId ? String(storeId) : null;
    if (this.socket?.connected) {
      this.socket.emit('switch-context');
      this._joinAuthorizedRooms();
    } else if (this.activeBusinessId) {
      this.connect({ businessId: this.activeBusinessId, storeId: this.activeStoreId }).catch(() => {});
    }
  }

  disconnect() {
    this.activeBusinessId = null;
    this.activeStoreId = null;
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
      this.isConnectedFlag = false;
    }
  }

  emit(event, data, ack) {
    if (!this.socket?.connected) return false;
    if (typeof ack === 'function') this.socket.emit(event, data, ack);
    else this.socket.emit(event, data);
    return true;
  }

  on(event, callback) {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, new Set());
    }
    const set = this.eventHandlers.get(event);
    if (set.has(callback)) return;
    set.add(callback);
    if (this.socket) {
      this.socket.on(event, callback);
    }
  }

  off(event, callback) {
    if (this.eventHandlers.has(event)) {
      if (callback) this.eventHandlers.get(event).delete(callback);
      else this.eventHandlers.delete(event);
    }
    if (this.socket) {
      if (callback) this.socket.off(event, callback);
      else this.socket.off(event);
    }
  }
}

export default new SocketService();
