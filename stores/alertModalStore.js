// stores/alertModalStore.js
// Global Zustand store driving GlobalAlertModal across the entire Storler mobile app.
// Supports queued alerts so back-to-back alerts never collide or drop.

import { create } from 'zustand';

function inferTone(title = '', message = '', buttons = []) {
  const combined = `${title} ${message}`.toLowerCase();
  if (buttons.some((b) => b?.style === 'destructive')) return 'error';
  if (/(error|fail|failed|invalid|denied|unable|wrong|cannot|missing|insufficient)/i.test(combined)) {
    return 'error';
  }
  if (/(success|created|saved|updated|deleted|completed|restored|sent|verified|printed|exported)/i.test(combined)) {
    return 'success';
  }
  if (/(warning|caution|confirm|are you sure|sign out|logout|deactivate|expire|limit)/i.test(combined)) {
    return 'warning';
  }
  return 'info';
}

export const useAlertModalStore = create((set, get) => ({
  visible: false,
  title: '',
  message: '',
  tone: 'info',
  buttons: [{ text: 'OK' }],
  cancelable: true,
  queue: [],

  showAlert: (title, message = '', buttons = null, options = {}) => {
    const normalizedButtons =
      Array.isArray(buttons) && buttons.length > 0 ? buttons : [{ text: 'OK' }];
    const item = {
      title: String(title || 'Notice'),
      message: message != null ? String(message) : '',
      buttons: normalizedButtons,
      tone: options?.tone || inferTone(title, message, normalizedButtons),
      cancelable: options?.cancelable !== false,
    };

    const state = get();
    if (state.visible) {
      // Deduplicate identical consecutive alert
      if (state.title === item.title && state.message === item.message) return;
      set({ queue: [...state.queue, item] });
      return;
    }

    set({
      visible: true,
      ...item,
    });
  },

  dismissAlert: () => {
    const { queue } = get();
    if (queue.length > 0) {
      const [next, ...rest] = queue;
      set({ visible: true, ...next, queue: rest });
    } else {
      set({ visible: false });
    }
  },
}));

export default useAlertModalStore;
