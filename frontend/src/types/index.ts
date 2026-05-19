export type BusType = 'regular' | 'pink';

export interface BusState {
  bus_id: string;
  bus_type: BusType;
  active: boolean;
  lat: number | null;
  lng: number | null;
  speed_kmh: number;
  bearing: number;
  last_updated: string | null;
}

export interface Stop {
  stop_id: number;
  name: string;
  lat: number;
  lng: number;
  is_terminal: boolean;
}

export type Severity = 'INFO' | 'WARNING' | 'CRITICAL';

export interface AlertMessage {
  alert_id: string;
  bus_id: string;
  alert_type: string;
  severity: Severity;
  message: string;
  lat?: number;
  lng?: number;
  created_at: string;
  resolved_at?: string | null;
}

export interface ETAResult {
  bus_id: string;
  stop_id: number;
  eta_seconds: number;
  eta_label: string;
}

export type WSMessage =
  | { type: 'SUBSCRIBED'; stop_id?: number }
  | { type: 'CLAIM_ACK'; success: boolean; session_token?: string; message: string; bus_id: string }
  | { type: 'BUS_UPDATE'; bus_id: string; lat: number; lng: number; bus_type: BusType; speed_kmh: number; timestamp: string }
  | { type: 'ETA_UPDATE'; bus_id: string; stop_id: number; eta_seconds: number; eta_label: string }
  | { type: 'ALERT'; alert_id: string; bus_id: string; alert_type: string; severity: Severity; message: string; timestamp: string }
  | { type: 'BUS_INACTIVE'; bus_id: string; reason: string };
