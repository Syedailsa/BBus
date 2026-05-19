import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Linking, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, ShieldCheck, Cpu, MapPin, ExternalLink, Heart } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { COLORS } from '../lib/constants';

export default function AboutScreen() {
  const router = useRouter();

  const handleOpenLink = (url: string) => {
    Linking.openURL(url).catch(err => console.error("Couldn't load page", err));
  };

  return (
    <View style={styles.mainContainer}>
      <StatusBar barStyle="dark-content" />
      
      {/* Header */}
      <View style={styles.headerBackground}>
        <SafeAreaView edges={['top']} style={styles.safeHeader}>
          <View style={styles.headerContent}>
            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
              <ArrowLeft color={COLORS.primaryRed} size={24} />
            </TouchableOpacity>
            
            <View style={styles.headerTitleContainer}>
              <Text style={styles.headerTitle}>About Us</Text>
            </View>
            <View style={{ width: 44 }} /> {/* Spacer to center title */}
          </View>
        </SafeAreaView>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* App Logo & Version Section */}
        <View style={styles.brandSection}>
          <View style={styles.logoCircle}>
            <Text style={styles.logoLetter}>B</Text>
          </View>
          <Text style={styles.brandTitle}>BusTrack Karachi</Text>
          <View style={styles.versionBadge}>
            <Text style={styles.versionText}>Version 1.0.0 (R-3 Edition)</Text>
          </View>
        </View>

        {/* Introduction Text */}
        <View style={styles.introCard}>
          <Text style={styles.introText}>
            BusTrack Karachi is a next-generation smart transit monitoring system designed specifically for the R-3 Bus Route. Our mission is to eliminate the uncertainty of public transport by providing real-time, highly accurate ETA updates for both Standard and Pink (Ladies Only) buses.
          </Text>
        </View>

        {/* Features Grid */}
        <Text style={styles.sectionHeading}>Core Technology</Text>
        
        <View style={styles.featureCard}>
          <View style={[styles.featureIconBox, { backgroundColor: COLORS.backgroundRed }]}>
            <MapPin color={COLORS.primaryRed} size={22} />
          </View>
          <View style={styles.featureTextContainer}>
            <Text style={styles.featureTitle}>Real-Time GPS Tracking</Text>
            <Text style={styles.featureDesc}>
              Live geographic data broadcasted via WebSockets directly from the bus conductors to your app with zero delay.
            </Text>
          </View>
        </View>

        <View style={styles.featureCard}>
          <View style={[styles.featureIconBox, { backgroundColor: COLORS.backgroundLight }]}>
            <Cpu color={COLORS.primaryRed} size={22} />
          </View>
          <View style={styles.featureTextContainer}>
            <Text style={styles.featureTitle}>AI-Driven Analytics</Text>
            <Text style={styles.featureDesc}>
              Powered by advanced LLM models to detect delays, traffic anomalies, and provide human-readable system alerts automatically.
            </Text>
          </View>
        </View>

        <View style={styles.featureCard}>
          <View style={[styles.featureIconBox, { backgroundColor: '#FEE2E2' }]}>
            <ShieldCheck color={COLORS.primaryRed} size={22} />
          </View>
          <View style={styles.featureTextContainer}>
            <Text style={styles.featureTitle}>Secure Authentication</Text>
            <Text style={styles.featureDesc}>
              Cryptographically secured session tokens prevent GPS spoofing and ensure data integrity.
            </Text>
          </View>
        </View>

        {/* Contact & Links */}
        <Text style={styles.sectionHeading}>Connect With Us</Text>
        <View style={styles.linkContainer}>
          <TouchableOpacity style={styles.linkRow} onPress={() => handleOpenLink('https://sindh.gov.pk')}>
            <Text style={styles.linkText}>Sindh Mass Transit Authority</Text>
            <ExternalLink color={COLORS.textMuted} size={18} />
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.linkRow} onPress={() => handleOpenLink('mailto:support@bustrack.pk')}>
            <Text style={styles.linkText}>Contact Support Team</Text>
            <ExternalLink color={COLORS.textMuted} size={18} />
          </TouchableOpacity>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.linkRow}>
            <Text style={styles.linkText}>Privacy Policy & Terms</Text>
            <ExternalLink color={COLORS.textMuted} size={18} />
          </TouchableOpacity>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Designed & Developed for</Text>
          <Text style={styles.footerBold}>The People of Karachi</Text>
          <View style={styles.heartRow}>
            <Text style={styles.footerText}>Made with</Text>
            <Heart color={COLORS.primaryRed} size={14} fill={COLORS.primaryRed} style={{ marginHorizontal: 4 }} />
            <Text style={styles.footerText}>in Pakistan</Text>
          </View>
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: COLORS.offWhite,
  },
  headerBackground: {
    backgroundColor: COLORS.white,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    shadowColor: COLORS.shadowLight,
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
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.primaryRed,
    letterSpacing: 0.5,
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 60,
  },
  brandSection: {
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 32,
  },
  logoCircle: {
    backgroundColor: COLORS.primaryRed,
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: COLORS.primaryRed,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  logoLetter: {
    color: COLORS.white,
    fontWeight: '900',
    fontSize: 36,
  },
  brandTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: COLORS.darkBlue,
    marginBottom: 8,
  },
  versionBadge: {
    backgroundColor: COLORS.backgroundLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  versionText: {
    color: COLORS.primaryRed,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  introCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 24,
    marginBottom: 32,
    shadowColor: COLORS.shadowLight,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 5,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  introText: {
    fontSize: 15,
    lineHeight: 24,
    color: COLORS.textDark,
    fontWeight: '600',
    textAlign: 'center',
  },
  sectionHeading: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.darkBlue,
    marginBottom: 16,
    marginLeft: 4,
    letterSpacing: 0.5,
  },
  featureCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  featureIconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  featureTextContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.darkBlue,
    marginBottom: 4,
  },
  featureDesc: {
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.textMedium,
    fontWeight: '500',
  },
  linkContainer: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingVertical: 8,
    marginBottom: 40,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    shadowColor: COLORS.shadowLight,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 4,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
  },
  linkText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.darkBlue,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.cardBorder,
  },
  footer: {
    alignItems: 'center',
    marginTop: 10,
    paddingBottom: 20,
  },
  footerText: {
    fontSize: 13,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  footerBold: {
    fontSize: 16,
    color: COLORS.darkBlue,
    fontWeight: '900',
    marginTop: 4,
    marginBottom: 12,
  },
  heartRow: {
    flexDirection: 'row',
    alignItems: 'center',
  }
});
