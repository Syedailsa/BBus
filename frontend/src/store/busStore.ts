import { create } from 'zustand';
import { BusState, ETAResult, Stop } from '../types';

interface BusStoreState {
  activeBuses: Record<string, BusState>;
  etas: Record<string, ETAResult>; // Key: bus_id
  stops: Stop[];
  selectedStopId: number | null;
  connectionStatus: 'connecting' | 'connected' | 'disconnected';
  
  // Actions
  setActiveBuses: (buses: BusState[]) => void;
  updateBusPosition: (update: { bus_id: string; lat: number; lng: number; bus_type: 'regular'|'pink'; speed_kmh: number; timestamp: string }) => void;
  setBusInactive: (bus_id: string) => void;
  updateETA: (eta: ETAResult) => void;
  setStops: (stops: Stop[]) => void;
  setSelectedStopId: (id: number | null) => void;
  setConnectionStatus: (status: 'connecting' | 'connected' | 'disconnected') => void;
}

export const useBusStore = create<BusStoreState>((set) => ({
  activeBuses: {},
  etas: {},
  stops: [],
  selectedStopId: null,
  connectionStatus: 'disconnected',

  setActiveBuses: (buses) => set((state) => {
    const newBuses = { ...state.activeBuses };
    buses.forEach(b => {
      newBuses[b.bus_id] = b;
    });
    return { activeBuses: newBuses };
  }),

  updateBusPosition: (update) => set((state) => ({
    activeBuses: {
      ...state.activeBuses,
      [update.bus_id]: {
        ...(state.activeBuses[update.bus_id] || { bus_id: update.bus_id, bus_type: update.bus_type }),
        lat: update.lat,
        lng: update.lng,
        speed_kmh: update.speed_kmh,
        last_updated: update.timestamp,
        active: true,
      }
    }
  })),

  setBusInactive: (bus_id) => set((state) => {
    const newBuses = { ...state.activeBuses };
    if (newBuses[bus_id]) {
      newBuses[bus_id].active = false;
    }
    const newEtas = { ...state.etas };
    delete newEtas[bus_id];
    return { activeBuses: newBuses, etas: newEtas };
  }),

  updateETA: (eta) => set((state) => ({
    etas: {
      ...state.etas,
      [eta.bus_id]: eta
    }
  })),

  setStops: (stops) => set({ stops }),
  setSelectedStopId: (id) => set({ selectedStopId: id }),
  setConnectionStatus: (status) => set({ connectionStatus: status })
}));
