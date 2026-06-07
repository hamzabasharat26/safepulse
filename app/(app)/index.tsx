// app/(app)/index.tsx
import React, { useEffect, useState, useCallback } from 'react';
import { StyleSheet, View, Text, ScrollView, RefreshControl, TouchableOpacity, Share, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, QrCode, Download, Share2, ShieldAlert, Scan, MessageSquare, PhoneCall, MapPin } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import QRCode from 'react-native-qrcode-svg';

import { useAuthStore } from '../../stores/authStore';
import { useUIStore } from '../../stores/uiStore';
import { Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { Spacing, Radius } from '../../constants/spacing';
import { Shadows } from '../../constants/shadows';
import { Endpoints } from '../../constants/endpoints';
import { apiRequest } from '../../lib/api';
import { supabase } from '../../lib/supabase';
import { useResponsive } from '../../hooks/useResponsive';
import { StatCard } from '../../components/ui/StatCard';
import { AlertFeedItem, AlertData } from '../../components/dashboard/AlertFeedItem';
import { Shimmer } from '../../components/ui/Shimmer';
import { EmptyState } from '../../components/ui/EmptyState';

export default function Dashboard() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { showToast } = useUIStore();
  const { isMobile } = useResponsive();

  const [stats, setStats] = useState({
    total_scans: 0,
    total_messages: 0,
    total_callbacks: 0,
    total_locations: 0,
    unread_count: 0,
  });
  const [alerts, setAlerts] = useState<AlertData[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, alertsRes] = await Promise.all([
        apiRequest(Endpoints.dashboard.stats),
        apiRequest(`${Endpoints.dashboard.alerts}?page=1&limit=5`),
      ]);
      setStats(statsRes.data);
      setAlerts(alertsRes.data.alerts);
    } catch (e) {
      console.error('Failed to load dashboard data', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchDashboardData();
  }, []);

  // Initial Fetch & Real-time setup
  useEffect(() => {
    fetchDashboardData();

    if (!user) return;

    // Supabase Real-time listener for incoming alerts
    const channel = supabase
      .channel(`public:alerts:user_id=eq.${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'alerts',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          showToast('New emergency alert received!', 'warning');
          // Reload dashboard data instantly
          fetchDashboardData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    const firstName = user?.name.split(' ')[0] || '';
    if (hour < 12) return `Good morning, ${firstName}`;
    if (hour < 18) return `Good afternoon, ${firstName}`;
    return `Good evening, ${firstName}`;
  };

  const getQRValue = () => {
    const baseUrl = process.env.EXPO_PUBLIC_APP_URL || 'https://safepulse.app';
    return `${baseUrl}/card/${user?.qr_unique_id}`;
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Scan my SafePulse Emergency Contact Card if found in distress: ${getQRValue()}`,
        url: getQRValue(),
      });
    } catch (error: any) {
      showToast('Sharing failed', 'danger');
    }
  };

  const handleDownload = () => {
    // Scaffold file download notification for demo purposes
    if (Platform.OS === 'web') {
      showToast('Sticker download started!', 'success');
    } else {
      showToast('PNG card downloaded to photo library!', 'success');
    }
  };

  const renderStats = () => {
    if (loading) {
      return (
        <View style={styles.statsSkeleton}>
          <Shimmer height={100} width="48%" borderRadius={16} />
          <Shimmer height={100} width="48%" borderRadius={16} />
          <Shimmer height={100} width="48%" borderRadius={16} />
          <Shimmer height={100} width="48%" borderRadius={16} />
        </View>
      );
    }

    if (isMobile) {
      return (
        <View style={styles.statsGrid}>
          <View style={styles.statsRow}>
            <View style={styles.statCol}>
              <StatCard value={stats.total_scans} label="Scans" type="scan" subtitle="+12%" />
            </View>
            <View style={styles.statCol}>
              <StatCard value={stats.total_messages} label="Messages" type="message" subtitle="Now" />
            </View>
          </View>
          <View style={styles.statsRow}>
            <View style={styles.statCol}>
              <StatCard value={stats.total_callbacks} label="Callbacks" type="callback" subtitle="Pending" />
            </View>
            <View style={styles.statCol}>
              <StatCard value={stats.total_locations} label="Locations" type="location" subtitle="Active" />
            </View>
          </View>
        </View>
      );
    }

    // Desktop: single row layout
    return (
      <View style={styles.desktopStatsRow}>
        <View style={styles.desktopStatCol}>
          <StatCard value={stats.total_scans} label="Sticker Scans" type="scan" subtitle="+12%" />
        </View>
        <View style={styles.desktopStatCol}>
          <StatCard value={stats.total_messages} label="Text Messages" type="message" subtitle="Now" />
        </View>
        <View style={styles.desktopStatCol}>
          <StatCard value={stats.total_callbacks} label="Callback Requests" type="callback" subtitle="Pending" />
        </View>
        <View style={styles.desktopStatCol}>
          <StatCard value={stats.total_locations} label="Shared Locations" type="location" subtitle="Active" />
        </View>
      </View>
    );
  };

  const renderAlertsList = () => {
    if (loading) {
      return (
        <View style={{ gap: 10 }}>
          <Shimmer height={72} borderRadius={12} />
          <Shimmer height={72} borderRadius={12} />
          <Shimmer height={72} borderRadius={12} />
        </View>
      );
    }

    if (alerts.length === 0) {
      return (
        <EmptyState
          Icon={Bell}
          title="All quiet here"
          description="Your sticker activity logs will show up here when scanned."
          style={styles.emptyCard}
        />
      );
    }

    return (
      <View>
        {alerts.map((alert) => (
          <AlertFeedItem key={alert.id} alert={alert} />
        ))}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Dynamic Header */}
      <View style={styles.header}>
        <View style={styles.headerInfo}>
          <Text style={styles.greeting}>{getGreeting()}</Text>
        </View>
        
        <TouchableOpacity 
          onPress={() => router.push('/alerts')} 
          style={styles.alertBtn}
          activeOpacity={0.6}
        >
          <Bell size={22} color="#2563EB" />
          {stats.unread_count > 0 && (
            <View style={styles.badgeCount}>
              <Text style={styles.badgeCountText}>{stats.unread_count}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
        bounces={true}
      >
        {/* Account Overview Section Label */}
        <Text style={styles.overviewLabel}>ACCOUNT OVERVIEW</Text>

        {renderStats()}

        {isMobile ? (
          // MOBILE VIEW
          <View style={styles.mobileBody}>
            {/* QR Card with Gradient */}
            <LinearGradient
              colors={['#1D4ED8', '#1E3A8A', '#0F2A6B']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.qrGradientCard}
            >
              <View style={styles.qrContentRow}>
                <View style={styles.qrContainer}>
                  <QRCode
                    value={getQRValue()}
                    size={64}
                    color="#000000"
                    backgroundColor="#FFFFFF"
                  />
                </View>
                
                <View style={styles.qrInfoCol}>
                  <Text style={styles.qrCardTitle}>Your QR Sticker</Text>
                  
                  <View style={styles.qrButtonsRow}>
                    <TouchableOpacity onPress={handleDownload} style={styles.qrActionBtn} activeOpacity={0.7}>
                      <Download size={14} color="#FFFFFF" style={{ marginRight: 6 }} />
                      <Text style={styles.qrActionBtnText}>Download</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleShare} style={styles.qrActionBtn} activeOpacity={0.7}>
                      <Share2 size={14} color="#FFFFFF" style={{ marginRight: 6 }} />
                      <Text style={styles.qrActionBtnText}>Share</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </LinearGradient>

            {/* Recent Activity */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recent Activity</Text>
              <TouchableOpacity onPress={() => router.push('/alerts')} activeOpacity={0.6}>
                <Text style={styles.seeAllLink}>View All</Text>
              </TouchableOpacity>
            </View>
            
            {renderAlertsList()}
          </View>
        ) : (
          // DESKTOP SPLIT COLUMN VIEW (60/40)
          <View style={styles.desktopSplit}>
            {/* Left Column: Full Feed */}
            <View style={styles.desktopLeftCol}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Recent Activity Logs</Text>
                <TouchableOpacity onPress={() => router.push('/alerts')} activeOpacity={0.6}>
                  <Text style={styles.seeAllLink}>Open Feed</Text>
                </TouchableOpacity>
              </View>
              {renderAlertsList()}
            </View>

            {/* Right Column: QR Sticker */}
            <View style={styles.desktopRightCol}>
              <Text style={styles.sectionTitle}>Your Sticker</Text>
              <LinearGradient
                colors={['#1E3A8A', '#0F2A6B', '#0A1E4D']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.desktopQRCard}
              >
                <View style={styles.desktopQRContainer}>
                  <QRCode
                    value={getQRValue()}
                    size={200}
                    color={Colors.primary}
                    backgroundColor="#FFFFFF"
                  />
                </View>
                <Text style={styles.desktopQRTitle}>Emergency Contact Sticker</Text>
                <Text style={styles.desktopQRSub}>Scan to instantly locate or reach guardians</Text>
                <Text style={styles.desktopQRUrl} numberOfLines={1}>{getQRValue()}</Text>
                
                <View style={styles.desktopQRActions}>
                  <TouchableOpacity onPress={handleDownload} style={styles.desktopQRBtn} activeOpacity={0.7}>
                    <Download size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
                    <Text style={styles.desktopQRBtnText}>Download PNG</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={handleShare} style={styles.desktopQRBtn} activeOpacity={0.7}>
                    <Share2 size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
                    <Text style={styles.desktopQRBtnText}>Share Link</Text>
                  </TouchableOpacity>
                </View>
              </LinearGradient>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bgSubtle,
  },
  header: {
    paddingHorizontal: Spacing[4],
    paddingTop: 24,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerInfo: {
    flex: 1,
  },
  greeting: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0F2A6B',
  },
  alertBtn: {
    padding: 8,
    position: 'relative',
  },
  badgeCount: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: Colors.danger,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  badgeCountText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: 'bold',
  },
  scrollContent: {
    padding: Spacing[4],
  },

  // Account Overview label
  overviewLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textTertiary,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  
  // Stats Skeletons
  statsSkeleton: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },

  // Stats Layouts
  statsGrid: {
    gap: 12,
    marginBottom: 20,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statCol: {
    flex: 1,
  },
  desktopStatsRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 32,
  },
  desktopStatCol: {
    flex: 1,
  },

  // Section titles
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: Typography.h4.fontSize,
    lineHeight: Typography.h4.lineHeight,
    fontFamily: Typography.h4.fontFamily,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  seeAllLink: {
    fontSize: Typography.body.fontSize,
    color: Colors.primary,
    fontWeight: '600',
  },
  emptyCard: {
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 40,
  },

  // Mobile QR Card — Gradient
  mobileBody: {
    marginTop: 4,
  },
  qrGradientCard: {
    borderRadius: Radius.lg,
    padding: Spacing[4],
    marginBottom: 20,
    ...Shadows.glow,
  },
  qrContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  qrContainer: {
    padding: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.md,
  },
  qrInfoCol: {
    flex: 1,
    marginLeft: Spacing[4],
    justifyContent: 'center',
  },
  qrCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  qrButtonsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  qrActionBtn: {
    flex: 1,
    height: 34,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    borderRadius: Radius.sm,
    paddingHorizontal: 8,
  },
  qrActionBtnText: {
    fontSize: 11,
    color: '#FFFFFF',
    fontWeight: '600',
  },

  // Desktop columns
  desktopSplit: {
    flexDirection: 'row',
    gap: 24,
  },
  desktopLeftCol: {
    flex: 3,
  },
  desktopRightCol: {
    flex: 2,
    gap: 12,
  },
  desktopQRCard: {
    borderRadius: Radius.lg,
    padding: 32,
    alignItems: 'center',
    ...Shadows.glow,
  },
  desktopQRContainer: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    marginBottom: 20,
  },
  desktopQRTitle: {
    fontSize: Typography.h3.fontSize,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 6,
  },
  desktopQRSub: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
    marginBottom: 16,
  },
  desktopQRUrl: {
    fontSize: Typography.tiny.fontSize,
    color: 'rgba(255,255,255,0.4)',
    fontFamily: Typography.mono.fontFamily,
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: Radius.xs,
    width: '100%',
    textAlign: 'center',
    marginBottom: 24,
  },
  desktopQRActions: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
  },
  desktopQRBtn: {
    flex: 1,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    borderRadius: Radius.md,
  },
  desktopQRBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
