import { apiFetch } from '../../utils/apiFetch';

/**
 * notificationsSlice
 *
 * Manages in-app notifications. Local push notifications are stored in Zustand
 * (and persisted to localStorage). The full notification history is fetched
 * on-demand from the server via fetchNotifications().
 */
export const createNotificationsSlice = (set) => ({
  // ─── Local push notifications (persisted) ───────────────────────────────
  notifications: [],

  addNotification: (notification) =>
    set((state) => ({
      notifications: [
        ...state.notifications,
        {
          id: Date.now(),
          type: 'info',
          duration: 5000,
          ...notification,
        },
      ],
    })),

  removeNotification: (id) =>
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id),
    })),

  clearNotifications: () => set({ notifications: [] }),

  // ─── Server-side notification history ───────────────────────────────────
  serverNotifications: [],
  serverNotifications_loading: false,
  serverNotifications_error: null,
  serverNotifications_meta: null, // { page, limit, total, total_pages }

  /**
   * Fetch notifications from the server.
   * @param {object} opts
   * @param {number} opts.page   — page number (default 1)
   * @param {number} opts.limit  — items per page (default 20)
   * @param {boolean} opts.append — if true, append to existing list (infinite scroll)
   */
  fetchNotifications: async ({ page = 1, limit = 20, append = false } = {}) => {
    set({ serverNotifications_loading: true, serverNotifications_error: null });
    try {
      const data = await apiFetch(
        `/api/v1/customer/notifications?page=${page}&limit=${limit}`
      );

      // Support varying API response shapes
      const list =
        data?.data?.notifications ??
        data?.data ??
        data?.notifications ??
        [];

      const meta =
        data?.data?.meta ??
        data?.meta ??
        { page, limit, total: list.length, total_pages: 1 };

      set((state) => ({
        serverNotifications: append
          ? [...state.serverNotifications, ...list]
          : list,
        serverNotifications_loading: false,
        serverNotifications_meta: meta,
      }));
    } catch (err) {
      set({
        serverNotifications_loading: false,
        serverNotifications_error: err.message,
      });
    }
  },

  /**
   * Mark a notification as read (fire-and-forget).
   * @param {number|string} notificationId
   */
  markNotificationRead: async (notificationId) => {
    try {
      await apiFetch(`/api/v1/customer/notifications/${notificationId}/read`, {
        method: 'PATCH',
      });
      // Update local state optimistically
      set((state) => ({
        serverNotifications: state.serverNotifications.map((n) =>
          n.id === notificationId ? { ...n, is_read: true } : n
        ),
      }));
    } catch {
      // Silently ignore — non-critical
    }
  },

  /**
   * Mark all server notifications as read.
   */
  markAllNotificationsRead: async () => {
    try {
      await apiFetch('/api/v1/customer/notifications/read-all', {
        method: 'PATCH',
      });
      set((state) => ({
        serverNotifications: state.serverNotifications.map((n) => ({
          ...n,
          is_read: true,
        })),
      }));
    } catch {
      // Silently ignore
    }
  },
});
