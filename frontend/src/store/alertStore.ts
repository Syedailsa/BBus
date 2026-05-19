import { create } from 'zustand';
import { AlertMessage } from '../types';

interface AlertStoreState {
  alerts: AlertMessage[];
  unreadCount: number;
  
  addAlert: (alert: AlertMessage) => void;
  setAlerts: (alerts: AlertMessage[]) => void;
  markAllRead: () => void;
}

export const useAlertStore = create<AlertStoreState>((set) => ({
  alerts: [],
  unreadCount: 0,

  addAlert: (alert) => set((state) => {
    // Check for duplicates
    if (state.alerts.some(a => a.alert_id === alert.alert_id)) {
      return state;
    }
    return {
      alerts: [alert, ...state.alerts],
      unreadCount: state.unreadCount + 1
    };
  }),

  setAlerts: (alerts) => set({ alerts, unreadCount: 0 }),
  markAllRead: () => set({ unreadCount: 0 })
}));
