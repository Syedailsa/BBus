import { Platform } from 'react-native';

const isAndroid = Platform.OS === 'android';
// Use 10.0.2.2 for Android emulator to access localhost, otherwise use localhost
// Provide fallbacks if env vars are missing
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || (isAndroid ? 'http://10.0.2.2:8000' : 'http://localhost:8000');
export const WS_BASE_URL = process.env.EXPO_PUBLIC_WS_URL || (isAndroid ? 'ws://10.0.2.2:8000' : 'ws://localhost:8000');

export const COLORS = {
  // ── Primary Palette ──
  primaryRed: '#E63946',        // Vibrant crimson — main CTA color
  primaryRedDark: '#C62828',    // Deep crimson for gradients/shadows
  primaryRedLight: '#FF6B6B',   // Soft warm red for highlights

  // ── Pink Bus ──
  pinkBus: '#EC407A',           // Hot pink for ladies bus
  pinkBusLight: '#F48FB1',      // Soft pink accent

  // ── Navy / Dark ──
  darkBlue: '#0D1B2A',         // Deep navy for headings & contrast
  darkBlueMedium: '#1B2838',   // Medium navy for cards
  darkBlueLight: '#2D3E50',    // Lighter navy for secondary text

  // ── Backgrounds ──
  backgroundLight: '#FFF0F3',  // Warm rose tint background
  backgroundRed: '#FFE0E6',    // Soft blush for conductor screen
  backgroundGradientStart: '#E63946',
  backgroundGradientEnd: '#FF8A80',

  // ── Neutrals ──
  white: '#FFFFFF',
  offWhite: '#FAFAFA',
  cardBg: '#FFFFFF',
  cardBorder: '#F0E6E8',

  // ── Text ──
  textDark: '#1A1A2E',
  textMedium: '#4A4A6A',
  textMuted: '#8E8EA0',
  textLight: '#B0B0C0',

  // ── Status Colors ──
  success: '#10B981',         // Green for connected/resolved
  successLight: '#D1FAE5',
  warning: '#F59E0B',         // Amber for warnings
  warningLight: '#FEF3C7',
  critical: '#EF4444',        // Red for critical alerts
  criticalLight: '#FEE2E2',
  info: '#3B82F6',            // Blue for info
  infoLight: '#DBEAFE',

  // ── Shadows ──
  shadowColor: '#1A1A2E',
  shadowLight: 'rgba(230, 57, 70, 0.15)',

  // ── Overlays ──
  overlay: 'rgba(13, 27, 42, 0.6)',
  glassBg: 'rgba(255, 255, 255, 0.85)',
  glassLightBg: 'rgba(255, 255, 255, 0.95)',
};
