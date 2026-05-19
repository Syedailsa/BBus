import { useEffect, useRef, useState, useCallback } from 'react';
import { WS_BASE_URL } from '../lib/constants';
import { useBusStore } from '../store/busStore';
import { useAlertStore } from '../store/alertStore';
import { WSMessage } from '../types';

export const useWebSocket = (type: 'commuter' | 'bus', busId?: string) => {
  const ws = useRef<WebSocket | null>(null);
  const reconnectTimeout = useRef<NodeJS.Timeout | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  
  const setConnectionStatus = useBusStore(state => state.setConnectionStatus);
  const updateBusPosition = useBusStore(state => state.updateBusPosition);
  const updateETA = useBusStore(state => state.updateETA);
  const setBusInactive = useBusStore(state => state.setBusInactive);
  const addAlert = useAlertStore(state => state.addAlert);

  const connect = useCallback(() => {
    // Don't connect bus WS without a busId
    if (type === 'bus' && !busId) return;

    setConnectionStatus('connecting');
    const url = type === 'commuter' ? `${WS_BASE_URL}/ws/commuter` : `${WS_BASE_URL}/ws/bus/${busId}`;
    
    ws.current = new WebSocket(url);

    ws.current.onopen = () => {
      setConnectionStatus('connected');
      setRetryCount(0); // Reset reconnect delay
    };

    ws.current.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data) as WSMessage;
        switch (msg.type) {
          case 'BUS_UPDATE':
            updateBusPosition(msg);
            break;
          case 'ETA_UPDATE':
            updateETA(msg);
            break;
          case 'ALERT':
            addAlert(msg);
            break;
          case 'BUS_INACTIVE':
            setBusInactive(msg.bus_id);
            break;
          // Handle other messages if needed
        }
      } catch (e) {
        console.error('Failed to parse WebSocket message', e);
      }
    };

    ws.current.onclose = () => {
      setConnectionStatus('disconnected');
      // Exponential backoff reconnect
      const delay = Math.min(1000 * Math.pow(2, retryCount), 30000);
      reconnectTimeout.current = setTimeout(() => {
        setRetryCount(prev => prev + 1);
        connect();
      }, delay);
    };
  }, [type, busId, retryCount, setConnectionStatus, updateBusPosition, updateETA, setBusInactive, addAlert]);

  useEffect(() => {
    // Don't connect bus WS without a busId
    if (type === 'bus' && !busId) return;
    
    connect();
    return () => {
      if (reconnectTimeout.current) clearTimeout(reconnectTimeout.current);
      if (ws.current) {
        ws.current.onclose = null; // Prevent reconnect on deliberate unmount
        ws.current.close();
      }
    };
  }, [connect]);

  const sendMessage = useCallback((msg: object) => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify(msg));
    }
  }, []);

  return { sendMessage };
};
