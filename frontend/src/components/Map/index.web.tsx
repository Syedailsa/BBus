import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Platform } from 'react-native';

// Types for map props
interface MapRegion {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
}

interface MarkerProps {
  coordinate: { latitude: number; longitude: number };
  title?: string;
  description?: string;
  pinColor?: string;
  children?: React.ReactNode;
}

interface PolylineProps {
  coordinates: { latitude: number; longitude: number }[];
  strokeColor?: string;
  strokeWidth?: number;
}

interface MapViewProps {
  style?: any;
  initialRegion?: MapRegion;
  children?: React.ReactNode;
}

// ── Custom SVG Icons ──
const createBusIcon = (color: string) => {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="36" height="44" viewBox="0 0 36 44">
      <defs>
        <filter id="shadow" x="-20%" y="-10%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#00000044"/>
        </filter>
      </defs>
      <g filter="url(#shadow)">
        <path d="M18 2C10.268 2 4 8.268 4 16c0 10.5 14 24 14 24s14-13.5 14-24c0-7.732-6.268-14-14-14z" fill="${color}" stroke="white" stroke-width="2"/>
        <circle cx="18" cy="16" r="7" fill="white" opacity="0.9"/>
        <text x="18" y="20" text-anchor="middle" font-size="10" font-weight="bold" fill="${color}" font-family="Arial">B</text>
      </g>
    </svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
};

const createUserIcon = () => {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <circle cx="16" cy="16" r="14" fill="rgba(59, 130, 246, 0.2)" />
      <circle cx="16" cy="16" r="8" fill="#3B82F6" stroke="white" stroke-width="2"/>
    </svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
};

const createStopIcon = () => {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" fill="#1A365D" stroke="white" stroke-width="2"/>
      <circle cx="12" cy="12" r="4" fill="white"/>
    </svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
};

// ── Components for web ──
export const Marker = ({ coordinate, title, description, pinColor }: MarkerProps) => null;
export const Polyline = ({ coordinates, strokeColor, strokeWidth }: PolylineProps) => null;

// ── MapView using Leaflet for web ──
export const MapView = ({ children, style, initialRegion }: MapViewProps) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const elementsRef = useRef<any[]>([]); // To store markers and polylines

  useEffect(() => {
    if (Platform.OS !== 'web') return;

    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }

    const initMap = async () => {
      const L = await import('leaflet');

      if (!mapContainerRef.current || mapInstanceRef.current) return;

      const center: [number, number] = initialRegion
        ? [initialRegion.latitude, initialRegion.longitude]
        : [24.8607, 67.0011];
      
      const zoom = initialRegion
        ? Math.round(Math.log2(360 / (initialRegion.latitudeDelta || 0.1)) + 1)
        : 12;

      const map = L.map(mapContainerRef.current, {
        center,
        zoom: Math.min(zoom, 16),
        zoomControl: true,
        attributionControl: true,
      });

      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap &copy; CARTO',
        maxZoom: 19,
      }).addTo(map);

      mapInstanceRef.current = map;
      setTimeout(() => map.invalidateSize(), 100);
    };

    initMap();

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update elements when children change
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    const L = require('leaflet');
    const map = mapInstanceRef.current;

    // Clear old elements
    elementsRef.current.forEach(el => el.remove());
    elementsRef.current = [];

    const childrenArray = React.Children.toArray(children);

    // Render Markers
    childrenArray.filter((child: any) => child?.type === Marker).forEach((child: any) => {
      const { coordinate, title, description, pinColor } = child.props;
      if (!coordinate) return;

      const isBus = title && title.startsWith('R3');
      const isUser = title === 'My Location';
      const iconUrl = isUser ? createUserIcon() : (isBus ? createBusIcon(pinColor || '#D32F2F') : createStopIcon());
      
      const icon = L.icon({
        iconUrl,
        iconSize: isBus ? [36, 44] : (isUser ? [32, 32] : [24, 24]),
        iconAnchor: isBus ? [18, 44] : (isUser ? [16, 16] : [12, 12]),
        popupAnchor: [0, isBus ? -44 : -12],
      });

      const marker = L.marker([coordinate.latitude, coordinate.longitude], { icon }).addTo(map);
      
      if (title || description) {
        const popup = `
          <div style="font-family: 'Inter', sans-serif; padding: 4px;">
            <strong style="color: #1A365D; font-size: 14px;">${title || ''}</strong>
            ${description ? `<br/><span style="color: #718096; font-size: 12px;">${description}</span>` : ''}
          </div>
        `;
        marker.bindPopup(popup);
      }

      elementsRef.current.push(marker);
    });

    // Render Polylines
    childrenArray.filter((child: any) => child?.type === Polyline).forEach((child: any) => {
      const { coordinates, strokeColor, strokeWidth } = child.props;
      if (!coordinates || coordinates.length === 0) return;

      const latlngs = coordinates.map((c: any) => [c.latitude, c.longitude]);
      const polyline = L.polyline(latlngs, {
        color: strokeColor || '#3B82F6',
        weight: strokeWidth || 4,
        opacity: 0.8,
        dashArray: '10, 10', // dashed line to look like a route preview
        lineJoin: 'round'
      }).addTo(map);

      elementsRef.current.push(polyline);
    });

  }, [children]);

  return (
    <View style={[styles.container, style]}>
      <div 
        ref={mapContainerRef as any} 
        style={{ width: '100%', height: '100%', position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} 
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, overflow: 'hidden' },
});

export default MapView;
