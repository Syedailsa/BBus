import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, RefreshControl, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AlertCircle, AlertTriangle, Info, ArrowLeft, RefreshCw, CheckCircle2, ShieldAlert } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { COLORS } from '../lib/constants';
import { apiClient } from '../lib/apiClient';
import { AlertMessage } from '../types';
import { useAlertStore } from '../store/alertStore';

export default function AlertsScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  const alerts = useAlertStore(state => state.alerts);
  const setAlerts = useAlertStore(state => state.setAlerts);
  const markAllRead = useAlertStore(state => state.markAllRead);

  const fetchAlerts = async () => {
    try {
      const data = await apiClient.getAlerts(50);
      setAlerts(data);
    } catch (e) {
      console.error('Failed to fetch alerts', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
    markAllRead();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchAlerts();
  };

  const getSeverityStyle = (severity: string) => {
    switch (severity) {
      case 'CRITICAL': 
        return {
          color: COLORS.critical,
          bg: COLORS.criticalLight,
          darkBg: '#FFE5E5',
          icon: <AlertCircle color={COLORS.critical} size={24} />,
          label: 'CRITICAL ALERT'
        };
      case 'WARNING': 
        return {
          color: COLORS.warning,
          bg: COLORS.warningLight,
          darkBg: '#FFF3CD',
          icon: <AlertTriangle color={COLORS.warning} size={24} />,
          label: 'WARNING'
        };
      case 'INFO': 
      default:
        return {
          color: COLORS.info,
          bg: COLORS.infoLight,
          darkBg: '#E5F3FF',
          icon: <Info color={COLORS.info} size={24} />,
          label: 'SYSTEM INFO'
        };
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' · ' + date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const renderAlert = ({ item }: { item: AlertMessage }) => {
    const style = getSeverityStyle(item.severity);
    const isPinkBus = item.bus_id === 'R3-P';
    const isResolved = !!item.resolved_at;

    return (
      <View style={[styles.alertCard, isResolved && styles.alertCardResolved]}>
        {/* Top Header of Card */}
        <View style={styles.cardHeader}>
          <View style={styles.headerLeft}>
            <View style={[styles.iconBox, { backgroundColor: style.darkBg }]}>
              {style.icon}
            </View>
            <View>
              <Text style={[styles.severityLabel, { color: style.color }]}>{style.label}</Text>
              <Text style={styles.timeText}>{formatDate(item.created_at)}</Text>
            </View>
          </View>
          
          <View style={[
            styles.busBadge, 
            { backgroundColor: isPinkBus ? COLORS.pinkBusLight : COLORS.backgroundRed }
          ]}>
            <Text style={[
              styles.busId, 
              { color: isPinkBus ? COLORS.pinkBus : COLORS.primaryRed }
            ]}>
              {item.bus_id}
            </Text>
          </View>
        </View>
        
        {/* Message Body */}
        <View style={styles.cardBody}>
          <Text style={[styles.alertMessage, isResolved && styles.alertMessageResolved]}>
            {item.message}
          </Text>
        </View>
        
        {/* Resolved Footer */}
        {isResolved && (
          <View style={styles.resolvedFooter}>
            <CheckCircle2 color={COLORS.success} size={16} />
            <Text style={styles.resolvedText}>
              Issue Resolved at {formatDate(item.resolved_at!)}
            </Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.mainContainer}>
      <StatusBar barStyle="dark-content" />
      
      {/* Theme Aligned Header */}
      <View style={styles.headerBackground}>
        <SafeAreaView edges={['top']} style={styles.safeHeader}>
          <View style={styles.headerContent}>
            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
              <ArrowLeft color={COLORS.primaryRed} size={24} />
            </TouchableOpacity>
            
            <View style={styles.headerTitleContainer}>
              <View>
                <Text style={styles.headerTitle}>System Alerts</Text>
                <Text style={styles.headerSub}>Live AI Monitoring</Text>
              </View>
            </View>

            <TouchableOpacity style={styles.refreshBtn} onPress={onRefresh}>
              <RefreshCw color={COLORS.primaryRed} size={20} />
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </View>

      {/* Content Area */}
      <View style={styles.contentContainer}>
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={COLORS.primaryRed} />
            <Text style={styles.loadingText}>Synchronizing with AI engine...</Text>
          </View>
        ) : (
          <FlatList
            data={alerts}
            keyExtractor={(item) => item.alert_id}
            renderItem={renderAlert}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl 
                refreshing={refreshing} 
                onRefresh={onRefresh} 
                colors={[COLORS.primaryRed]}
                tintColor={COLORS.primaryRed}
              />
            }
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <View style={styles.emptyIconWrapper}>
                  <View style={styles.emptyIconBg}>
                    <ShieldAlert color={COLORS.primaryRed} size={42} />
                  </View>
                </View>
                <Text style={styles.emptyText}>All Clear</Text>
                <Text style={styles.emptySubtext}>
                  The AI monitoring system detects no issues. All R-3 buses are operating on schedule.
                </Text>
              </View>
            }
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: COLORS.backgroundLight, // Warm rose tint background matching theme
  },
  headerBackground: {
    backgroundColor: COLORS.white,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    shadowColor: COLORS.shadowLight, // Red tinted shadow
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 10,
    zIndex: 10,
  },
  safeHeader: {
    width: '100%',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 20,
    paddingBottom: 28,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.backgroundLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.primaryRed,
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  headerSub: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '700',
    letterSpacing: 1,
    marginTop: 2,
    textAlign: 'center',
  },
  refreshBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.backgroundLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentContainer: {
    flex: 1,
    marginTop: -10,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  loadingText: {
    color: COLORS.primaryRed,
    fontSize: 15,
    fontWeight: '700',
  },
  listContainer: {
    padding: 20,
    paddingTop: 30,
    paddingBottom: 40,
  },
  alertCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 20,
    marginBottom: 16,
    shadowColor: COLORS.shadowLight,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 6,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  alertCardResolved: {
    opacity: 0.7,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  severityLabel: {
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1,
    marginBottom: 2,
  },
  timeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  busBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  busId: {
    fontWeight: '900',
    fontSize: 12,
    letterSpacing: 0.5,
  },
  cardBody: {
    paddingLeft: 2,
  },
  alertMessage: {
    fontSize: 16,
    color: COLORS.textDark,
    fontWeight: '600',
    lineHeight: 24,
  },
  alertMessageResolved: {
    color: COLORS.textMedium,
    textDecorationLine: 'line-through',
  },
  resolvedFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.cardBorder,
    borderStyle: 'dashed',
    gap: 8,
  },
  resolvedText: {
    color: COLORS.success,
    fontSize: 13,
    fontWeight: '700',
  },
  emptyContainer: {
    paddingVertical: 60,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIconWrapper: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.backgroundRed,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  emptyIconBg: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.backgroundLight,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primaryRed,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  emptyText: {
    color: COLORS.primaryRed,
    fontSize: 24,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 12,
  },
  emptySubtext: {
    color: COLORS.textMedium,
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 20,
  }
});
