import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Text, ActivityIndicator, TouchableOpacity } from 'react-native';
import MapView, { Marker, Polyline } from '../components/Map';
import { useWebSocket } from '../hooks/useWebSocket';
import { useBusStore } from '../store/busStore';
import { apiClient } from '../lib/apiClient';
import { COLORS } from '../lib/constants';
import { Menu, Navigation, Bell, Info } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import ETAPanel from '../components/ETAPanel';
import * as Location from 'expo-location';

export default function CommuterHome() {
  const { activeBuses, connectionStatus } = useBusStore();
  const [loading, setLoading] = useState(true);
  const [menuVisible, setMenuVisible] = useState(false);
  const [userLocation, setUserLocation] = useState<{ latitude: number, longitude: number } | null>(null);
  const [routeCoords, setRouteCoords] = useState<{ latitude: number, longitude: number }[]>([]);
  const router = useRouter();

  // Connect WebSocket for commuter
  useWebSocket('commuter');

  useEffect(() => {
    // Initial fetch of active buses
    const loadData = async () => {
      try {
        const buses = await apiClient.getBuses();
        useBusStore.getState().setActiveBuses(buses);
        
        const fetchedStops = await apiClient.getStops();
        useBusStore.getState().setStops(fetchedStops);
        if (fetchedStops.length > 0) {
          useBusStore.getState().setSelectedStopId(fetchedStops[0].stop_id);
        }

        // Get User Location
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          let location = await Location.getCurrentPositionAsync({});
          setUserLocation({
            latitude: location.coords.latitude,
            longitude: location.coords.longitude
          });
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  // Fetch Route from User to Nearest Bus
  useEffect(() => {
    const fetchRoute = async () => {
      const activeBusList = Object.values(activeBuses).filter(b => b.active && b.lat && b.lng);
      if (!userLocation || activeBusList.length === 0) return;

      // For simplicity, draw route to the first active bus
      const targetBus = activeBusList[0];

      try {
        // Using OSRM free public routing API for demo purposes
        const response = await fetch(
          `https://router.project-osrm.org/route/v1/driving/${userLocation.longitude},${userLocation.latitude};${targetBus.lng},${targetBus.lat}?overview=full&geometries=geojson`
        );
        const data = await response.json();
        
        if (data.routes && data.routes.length > 0) {
          const coordinates = data.routes[0].geometry.coordinates.map((coord: [number, number]) => ({
            latitude: coord[1],
            longitude: coord[0]
          }));
          setRouteCoords(coordinates);
        }
      } catch (error) {
        console.error("Failed to fetch route:", error);
      }
    };

    fetchRoute();
  }, [userLocation, activeBuses]); // Refetch route if user moves or bus moves

  const INITIAL_REGION = {
    latitude: 24.8907,
    longitude: 67.0611, // Centered near active route stops
    latitudeDelta: 0.12,
    longitudeDelta: 0.12,
  };

  return (
    <View style={styles.container}>
      {/* Map View */}
      <MapView
        style={styles.map}
        initialRegion={userLocation ? { ...userLocation, latitudeDelta: 0.08, longitudeDelta: 0.08 } : INITIAL_REGION}
      >
        {/* User Location Marker */}
        {userLocation && (
          <Marker
            coordinate={userLocation}
            title="My Location"
            description="You are here"
          />
        )}

        {/* Route Line */}
        {routeCoords.length > 0 && (
          <Polyline 
            coordinates={routeCoords} 
            strokeColor={COLORS.info} 
            strokeWidth={5} 
          />
        )}

        {/* Active Bus Markers */}
        {Object.values(activeBuses).filter(b => b.active && b.lat && b.lng).map((bus) => (
          <Marker
            key={bus.bus_id}
            coordinate={{ latitude: bus.lat!, longitude: bus.lng! }}
            title={bus.bus_id}
            description={bus.bus_type === 'pink' ? 'Ladies Only Bus (R-3)' : 'Standard R-3 Bus'}
            pinColor={bus.bus_type === 'pink' ? COLORS.pinkBus : COLORS.primaryRed}
          />
        ))}
      </MapView>

      {/* Floating Header */}
      <SafeAreaView style={styles.headerContainer} pointerEvents="box-none">
        <View style={styles.header}>
          <View style={styles.logoBadge}>
            <View style={styles.logoCircle}>
              <Text style={styles.logoLetter}>B</Text>
            </View>
            <View>
              <Text style={styles.logoText}>BusTrack</Text>
              <Text style={styles.logoSubtext}>Karachi R-3</Text>
            </View>
          </View>

          <View style={styles.headerActions}>
            {/* Connection Status Badge */}
            <View style={[styles.statusBadge, {
              backgroundColor: connectionStatus === 'connected' ? COLORS.successLight : 
                               connectionStatus === 'connecting' ? COLORS.warningLight : COLORS.criticalLight
            }]}>
              <View style={[styles.statusDot, {
                backgroundColor: connectionStatus === 'connected' ? COLORS.success : 
                                 connectionStatus === 'connecting' ? COLORS.warning : COLORS.critical
              }]} />
              <Text style={[styles.statusText, {
                color: connectionStatus === 'connected' ? COLORS.success : 
                       connectionStatus === 'connecting' ? COLORS.warning : COLORS.critical
              }]}>
                {connectionStatus === 'connected' ? 'Live' : 
                 connectionStatus === 'connecting' ? 'Connecting...' : 'Offline'}
              </Text>
            </View>

            <TouchableOpacity style={styles.menuCircle} onPress={() => setMenuVisible(!menuVisible)}>
              <Menu color={COLORS.darkBlue} size={22} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Dropdown Menu */}
        {menuVisible && (
          <View style={styles.dropdownMenu}>
            <TouchableOpacity style={styles.menuItem} onPress={() => { setMenuVisible(false); router.push('/track'); }}>
              <View style={styles.menuIconContainer}>
                <Navigation color={COLORS.primaryRed} size={18} />
              </View>
              <Text style={styles.menuItemText}>Conductor Mode</Text>
            </TouchableOpacity>
            
            <View style={styles.menuDivider} />
            
            <TouchableOpacity style={styles.menuItem} onPress={() => { setMenuVisible(false); router.push('/alerts'); }}>
              <View style={styles.menuIconContainer}>
                <Bell color={COLORS.primaryRed} size={18} />
              </View>
              <Text style={styles.menuItemText}>Alerts History</Text>
            </TouchableOpacity>
            
            <View style={styles.menuDivider} />
            
            <TouchableOpacity style={styles.menuItem} onPress={() => { setMenuVisible(false); router.push('/about'); }}>
              <View style={styles.menuIconContainer}>
                <Info color={COLORS.primaryRed} size={18} />
              </View>
              <Text style={styles.menuItemText}>About Us</Text>
            </TouchableOpacity>
          </View>
        )}
      </SafeAreaView>

      {/* Bottom ETA Panel */}
      <ETAPanel />

      {/* Loading Overlay */}
      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={COLORS.primaryRed} />
          <Text style={styles.loadingText}>Fetching R-3 Routes & Stops...</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.backgroundLight,
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  headerContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.glassBg,
    paddingVertical: 8,
    paddingLeft: 8,
    paddingRight: 16,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    shadowColor: COLORS.shadowColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 5,
  },
  logoCircle: {
    backgroundColor: COLORS.primaryRed,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    shadowColor: COLORS.primaryRed,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 2,
  },
  logoLetter: {
    color: COLORS.white,
    fontWeight: '900',
    fontSize: 18,
  },
  logoText: {
    color: COLORS.darkBlue,
    fontWeight: '900',
    fontSize: 16,
    lineHeight: 18,
  },
  logoSubtext: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '600',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    shadowColor: COLORS.shadowColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '800',
  },
  menuCircle: {
    backgroundColor: COLORS.glassBg,
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    shadowColor: COLORS.shadowColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 5,
  },
  dropdownMenu: {
    backgroundColor: COLORS.glassLightBg,
    position: 'absolute',
    top: 76,
    right: 16,
    borderRadius: 20,
    paddingVertical: 6,
    width: 210,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.8)',
    shadowColor: COLORS.shadowColor,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 10,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  menuIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.backgroundLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  menuItemText: {
    color: COLORS.darkBlue,
    fontSize: 15,
    fontWeight: '800',
  },
  menuDivider: {
    height: 1,
    backgroundColor: COLORS.cardBorder,
    marginHorizontal: 16,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(13, 27, 42, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '800',
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
});
