import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useBusStore } from '../store/busStore';
import { COLORS } from '../lib/constants';
import { Map, Users, Radio, Navigation } from 'lucide-react-native';
import { useWebSocket } from '../hooks/useWebSocket';

export default function ETAPanel() {
  const { activeBuses, etas, stops, selectedStopId, setSelectedStopId } = useBusStore();
  const { sendMessage } = useWebSocket('commuter');

  // Find the selected stop object for display
  const selectedStop = stops.find(s => s.stop_id === selectedStopId) || stops[0] || { name: 'Loading stops...' };

  // Handle stop selection
  const handleStopSelect = (stopId: number) => {
    setSelectedStopId(stopId);
    sendMessage({ type: 'SUBSCRIBE', stop_id: stopId });
  };

  // Subscribe to initial stop when stops are loaded
  React.useEffect(() => {
    if (selectedStopId) {
      sendMessage({ type: 'SUBSCRIBE', stop_id: selectedStopId });
    }
  }, [selectedStopId, sendMessage]);

  // Merge active buses with ETAs
  const busesWithEtas = Object.values(activeBuses).filter(b => b.active).map(bus => {
    return {
      ...bus,
      eta: etas[bus.bus_id] ? etas[bus.bus_id].eta_label : '... mins'
    };
  });

  return (
    <View style={styles.container}>
      <View style={styles.dragHandle} />
      
      {/* Stops Pill Selector */}
      <View style={styles.stopsScrollContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stopsScroll}>
          {stops.map((stop) => {
            const isSelected = selectedStopId === stop.stop_id;
            return (
              <TouchableOpacity
                key={stop.stop_id}
                onPress={() => handleStopSelect(stop.stop_id)}
                style={[styles.stopPill, isSelected ? styles.stopPillSelected : styles.stopPillUnselected]}
              >
                <Text style={[styles.stopPillText, isSelected ? styles.stopPillTextSelected : styles.stopPillTextUnselected]}>
                  {stop.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.headerRow}>
        <View style={styles.titleContainer}>
          <Text style={styles.preTitle}>NEAREST STOP</Text>
          <Text style={styles.title} numberOfLines={1}>{selectedStop.name}</Text>
        </View>
        
        <View style={styles.liveBadge}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>Live Tracker</Text>
        </View>
      </View>

      <ScrollView style={styles.cardsContainer} showsVerticalScrollIndicator={false}>
        {busesWithEtas.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconCircle}>
              <Radio color={COLORS.textMuted} size={28} />
            </View>
            <Text style={styles.emptyText}>No active buses on R-3 route right now.</Text>
            <Text style={styles.emptySubtext}>Active conductor broadcasts will appear here in real time.</Text>
          </View>
        ) : (
          busesWithEtas.map((bus) => {
            const isPink = bus.bus_type === 'pink';
            const cardBg = isPink ? COLORS.pinkBus : COLORS.primaryRed;
            
            // Format ETA values cleanly
            const etaParts = bus.eta.split(' ');
            const number = etaParts[0] || '...';
            const unit = etaParts[1] || 'mins';

            return (
              <View key={bus.bus_id} style={[styles.card, { backgroundColor: cardBg }]}>
                <View style={styles.cardLeft}>
                  <View style={styles.iconCircle}>
                    {isPink ? (
                      <Users color={COLORS.white} size={20} />
                    ) : (
                      <Navigation color={COLORS.white} size={20} />
                    )}
                  </View>
                  <View style={styles.busDetails}>
                    <Text style={styles.busId}>{bus.bus_id}</Text>
                    <View style={styles.typeBadge}>
                      <Text style={styles.typeText}>{isPink ? 'LADIES ONLY' : 'STANDARD'}</Text>
                    </View>
                  </View>
                </View>
                
                <View style={styles.cardRight}>
                  <Text style={styles.etaValue}>{number}</Text>
                  <Text style={styles.etaLabel}>{unit.toUpperCase()}</Text>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingTop: 12,
    paddingHorizontal: 20,
    paddingBottom: 24,
    shadowColor: COLORS.shadowColor,
    shadowOffset: { width: 0, height: -12 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 20,
    height: '46%', // perfect overlay height
  },
  dragHandle: {
    width: 36,
    height: 4,
    backgroundColor: COLORS.cardBorder,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
  },
  stopsScrollContainer: {
    marginHorizontal: -20,
    marginBottom: 16,
  },
  stopsScroll: {
    paddingHorizontal: 20,
    gap: 8,
  },
  stopPill: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
  },
  stopPillSelected: {
    backgroundColor: COLORS.primaryRed,
    borderColor: COLORS.primaryRed,
    shadowColor: COLORS.primaryRed,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  stopPillUnselected: {
    backgroundColor: COLORS.offWhite,
    borderColor: COLORS.cardBorder,
  },
  stopPillText: {
    fontWeight: '800',
    fontSize: 13,
  },
  stopPillTextSelected: {
    color: COLORS.white,
  },
  stopPillTextUnselected: {
    color: COLORS.darkBlue,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  titleContainer: {
    flex: 1,
    paddingRight: 10,
  },
  preTitle: {
    fontSize: 10,
    fontWeight: '900',
    color: COLORS.textMuted,
    letterSpacing: 1.5,
    marginBottom: 2,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.darkBlue,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.backgroundLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.primaryRed,
    marginRight: 6,
  },
  liveText: {
    color: COLORS.primaryRed,
    fontWeight: '900',
    fontSize: 11,
    letterSpacing: 0.5,
  },
  cardsContainer: {
    flex: 1,
  },
  emptyContainer: {
    paddingVertical: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.offWhite,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.darkBlue,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  card: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 22,
    marginBottom: 12,
    shadowColor: COLORS.shadowColor,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 4,
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  busDetails: {
    gap: 2,
  },
  busId: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '900',
  },
  typeBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  typeText: {
    color: COLORS.white,
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  cardRight: {
    alignItems: 'flex-end',
  },
  etaValue: {
    color: COLORS.white,
    fontSize: 26,
    fontWeight: '950',
    lineHeight: 28,
  },
  etaLabel: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '900',
    opacity: 0.8,
    letterSpacing: 1,
  }
});
