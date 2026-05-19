import { API_BASE_URL } from './constants';
import { BusState, Stop, AlertMessage } from '../types';

export const apiClient = {
  async getBuses(): Promise<BusState[]> {
    const res = await fetch(`${API_BASE_URL}/api/buses`);
    if (!res.ok) throw new Error('Failed to fetch buses');
    return res.json();
  },

  async getStops(): Promise<Stop[]> {
    const res = await fetch(`${API_BASE_URL}/api/stops?route=R3`);
    if (!res.ok) throw new Error('Failed to fetch stops');
    return res.json();
  },

  async getAlerts(limit = 20): Promise<AlertMessage[]> {
    const res = await fetch(`${API_BASE_URL}/api/alerts?limit=${limit}`);
    if (!res.ok) throw new Error('Failed to fetch alerts');
    return res.json();
  },

  async claimBus(bus_id: string, bus_type: string): Promise<{ success: boolean; session_token: string; bus_id: string }> {
    const res = await fetch(`${API_BASE_URL}/api/buses/claim`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bus_id, bus_type }),
    });
    if (!res.ok) throw new Error('Failed to claim bus');
    return res.json();
  },

  async releaseBus(bus_id: string, session_token: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE_URL}/api/buses/release`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bus_id, session_token }),
    });
    if (!res.ok) throw new Error('Failed to release bus');
    return res.json();
  }
};
