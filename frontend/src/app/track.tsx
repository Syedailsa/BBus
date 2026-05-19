import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Radio, ArrowLeft, ShieldCheck, MapPin } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { COLORS } from '../lib/constants';
import { apiClient } from '../lib/apiClient';
import { useWebSocket } from '../hooks/useWebSocket';
import * as Location from 'expo-location';

const BUS_SLOTS = [
  { id: 'R3-01', type: 'regular', label: 'STD BUS 01' },
  { id: 'R3-02', type: 'regular', label: 'STD BUS 02' },
  { id: 'R3-03', type: 'regular', label: 'STD BUS 03' },
  { id: 'R3-04', type: 'regular', label: 'STD BUS 04' },
  { id: 'R3-05', type: 'regular', label: 'STD BUS 05' },
  { id: 'R3-P',  type: 'pink',    label: 'LADIES PINK' },
];

export default function TrackScreen() {
  const router = useRouter();
  const [claimedBus, setClaimedBus] = useState<string | null>(null);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [claiming, setClaiming] = useState<string | null>(null);

  // If claimed, connect WS
  const { sendMessage } = useWebSocket('bus', claimedBus || undefined);

  // Send GPS ping every 5 seconds
  React.useEffect(() => {
    let interval: NodeJS.Timeout;
    
    const sendLocation = async () => {
      if (claimedBus && sessionToken) {
        try {
          let location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
          
          sendMessage({
            type: 'GPS_PING',
            bus_id: claimedBus,
            lat: location.coords.latitude,
            lng: location.coords.longitude,
            accuracy: location.coords.accuracy,
            timestamp: new Date().toISOString(),
            session_token: sessionToken
          });
        } catch (error) {
          console.error("GPS fetch error:", error);
        }
      }
    };

    if (claimedBus) {
      interval = setInterval(sendLocation, 5000);
      sendLocation(); // Immediate first ping
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [claimedBus, sessionToken, sendMessage]);

  // Handle release on unmount
  React.useEffect(() => {
    return () => {
      if (claimedBus && sessionToken) {
        sendMessage({
          type: 'RELEASE_BUS',
          bus_id: claimedBus,
          session_token: sessionToken
        });
      }
    };
  }, [claimedBus, sessionToken, sendMessage]);

  const handleClaim = async (busId: string, busType: string) => {
    setClaiming(busId);
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'GPS Location access is required to broadcast bus coordinates.');
        setClaiming(null);
        return;
      }

      // API call to claim
      const res = await apiClient.claimBus(busId, busType);
      setSessionToken(res.session_token);
      setClaimedBus(busId);
      Alert.alert(
        'Bus Slot Claimed ✓', 
        `You are now broadcasting live GPS coordinates as ${busId}. Please keep this screen open while driving.`
      );
    } catch (e) {
      console.error(e);
      Alert.alert('Error', 'Could not claim this bus slot. It might be already active.');
    } finally {
      setClaiming(null);
    }
  };

  const handleRelease = async () => {
    if (claimedBus && sessionToken) {
      try {
        await apiClient.releaseBus(claimedBus, sessionToken);
        sendMessage({
          type: 'RELEASE_BUS',
          bus_id: claimedBus,
          session_token: sessionToken
        });
      } catch (e) {
        console.error(e);
      }
    }
    setClaimedBus(null);
    setSessionToken(null);
  };

  if (claimedBus) {
    const isPink = claimedBus === 'R3-P';
    return (
      <SafeAreaView style={styles.activeContainer}>
        <View style={styles.activeContent}>
          <View style={[
            styles.pulseCircle, 
            isPink ? { backgroundColor: COLORS.pinkBus, shadowColor: COLORS.pinkBus } : { backgroundColor: COLORS.primaryRed, shadowColor: COLORS.primaryRed }
          ]}>
            <Radio color="white" size={54} />
          </View>
          
          <View style={styles.liveIndicator}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>BROADCASTING LIVE</Text>
          </View>

          <Text style={styles.liveTitle}>{claimedBus}</Text>
          <Text style={styles.liveSub}>
            Karachi R-3 commuters are receiving your live ETA updates via Google Maps. Keep this screen active.
          </Text>

          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <MapPin color={COLORS.primaryRed} size={18} />
              <Text style={styles.infoLabel}>GPS Status:</Text>
              <Text style={styles.infoValue}>Active (5s pings)</Text>
            </View>
            <View style={styles.infoRow}>
              <ShieldCheck color={COLORS.success} size={18} />
              <Text style={styles.infoLabel}>Security Token:</Text>
              <Text style={styles.infoValue}>Secured (SHA-256)</Text>
            </View>
          </View>
          
          <TouchableOpacity style={styles.releaseBtn} onPress={handleRelease}>
            <Text style={styles.releaseBtnText}>Stop Tracking & Release Slot</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <ArrowLeft color={COLORS.darkBlue} size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Conductor Mode</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.headerBox}>
        <Text style={styles.mainTitle}>Conductor Console</Text>
        <Text style={styles.subTitle}>Select your active R-3 bus below to start broadcasting live GPS coordinates.</Text>
      </View>

      <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
        {BUS_SLOTS.map((bus) => {
          const isPink = bus.type === 'pink';
          const iconColor = isPink ? COLORS.pinkBus : COLORS.primaryRed;
          const isCurrentClaiming = claiming === bus.id;
          
          return (
            <TouchableOpacity 
              key={bus.id} 
              style={[styles.slotCard, isPink && styles.slotCardPink]}
              onPress={() => handleClaim(bus.id, bus.type)}
              disabled={claiming !== null}
            >
              {isCurrentClaiming ? (
                <ActivityIndicator size="small" color={iconColor} style={styles.loader} />
              ) : (
                <View style={[styles.slotIconCircle, { backgroundColor: iconColor }]}>
                  <Radio color={COLORS.white} size={22} />
                </View>
              )}
              
              <Text style={styles.slotId}>{bus.id}</Text>
              
              <View style={[
                styles.slotBadge, 
                { backgroundColor: isPink ? COLORS.pinkBusLight + '22' : COLORS.backgroundLight }
              ]}>
                <Text style={[
                  styles.slotBadgeText, 
                  { color: isPink ? COLORS.pinkBus : COLORS.primaryRed }
                ]}>
                  {bus.label}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.offWhite,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  backBtn: {
    padding: 8,
    borderRadius: 12,
    backgroundColor: COLORS.backgroundLight,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.darkBlue,
  },
  headerBox: {
    backgroundColor: COLORS.primaryRed,
    margin: 16,
    padding: 24,
    borderRadius: 24,
    shadowColor: COLORS.primaryRed,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  mainTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: COLORS.white,
    marginBottom: 8,
  },
  subTitle: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 8,
    paddingBottom: 40,
    justifyContent: 'center',
  },
  slotCard: {
    backgroundColor: COLORS.white,
    width: '44%',
    margin: 8,
    borderRadius: 24,
    paddingVertical: 24,
    paddingHorizontal: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    shadowColor: COLORS.shadowColor,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 4,
  },
  slotCardPink: {
    borderColor: COLORS.pinkBusLight,
    borderWidth: 1.5,
  },
  slotIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: COLORS.shadowColor,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  loader: {
    height: 48,
    marginBottom: 12,
  },
  slotId: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.darkBlue,
    marginBottom: 8,
  },
  slotBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 10,
  },
  slotBadgeText: {
    fontWeight: '800',
    fontSize: 10,
    letterSpacing: 0.5,
  },
  activeContainer: {
    flex: 1,
    backgroundColor: COLORS.darkBlue,
  },
  activeContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 16,
  },
  pulseCircle: {
    width: 130,
    height: 130,
    borderRadius: 65,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 12,
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.success,
    marginRight: 8,
  },
  liveText: {
    color: COLORS.white,
    fontWeight: '900',
    fontSize: 11,
    letterSpacing: 1.5,
  },
  liveTitle: {
    fontSize: 48,
    fontWeight: '900',
    color: COLORS.white,
  },
  liveSub: {
    fontSize: 14,
    color: COLORS.textLight,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  infoCard: {
    width: '100%',
    backgroundColor: COLORS.darkBlueMedium,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    gap: 14,
    marginBottom: 24,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  infoLabel: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  infoValue: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
    marginLeft: 'auto',
  },
  releaseBtn: {
    backgroundColor: COLORS.white,
    width: '100%',
    paddingVertical: 18,
    borderRadius: 24,
    alignItems: 'center',
    shadowColor: COLORS.white,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  releaseBtnText: {
    color: COLORS.primaryRed,
    fontWeight: '900',
    fontSize: 16,
  }
});
