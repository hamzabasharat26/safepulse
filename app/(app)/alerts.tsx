// app/(app)/alerts.tsx
import React, { useEffect, useState, useCallback } from 'react';
import { StyleSheet, View, Text, FlatList, RefreshControl, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Bell } from 'lucide-react-native';

import { useAuthStore } from '../../stores/authStore';
import { useUIStore } from '../../stores/uiStore';
import { Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { Spacing, Radius } from '../../constants/spacing';
import { Endpoints } from '../../constants/endpoints';
import { apiRequest } from '../../lib/api';
import { supabase } from '../../lib/supabase';
import { AlertFeedItem, AlertData } from '../../components/dashboard/AlertFeedItem';
import { EmptyState } from '../../components/ui/EmptyState';
import { Shimmer } from '../../components/ui/Shimmer';

const FILTER_TABS = [
  { key: 'all', label: 'All Alerts' },
  { key: 'scan', label: 'Scans' },
  { key: 'message', label: 'Messages' },
  { key: 'callback', label: 'Callbacks' },
  { key: 'location', label: 'Locations' },
];

export default function AlertsScreen() {
  const { user } = useAuthStore();
  const { showToast } = useUIStore();

  const [alerts, setAlerts] = useState<AlertData[]>([]);
  const [activeTab, setActiveTab] = useState('all');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Fetch alerts from backend
  const fetchAlerts = async (pageNum: number, tabKey: string, isAppend = false) => {
    try {
      const typeParam = tabKey === 'all' ? 'all' : tabKey;
      const url = `${Endpoints.dashboard.alerts}?page=${pageNum}&limit=20&type=${typeParam}`;
      const response = await apiRequest(url);
      
      const newAlerts = response.data.alerts;
      
      if (isAppend) {
        setAlerts((prev) => [...prev, ...newAlerts]);
      } else {
        setAlerts(newAlerts);
      }
      
      setHasMore(response.data.has_more);
    } catch (e) {
      console.error('Failed to fetch alerts', e);
    } finally {
      setLoading(false);
      setLoadingMore(false);
      setRefreshing(false);
    }
  };

  // Initial load
  useEffect(() => {
    setLoading(true);
    setPage(1);
    fetchAlerts(1, activeTab);
  }, [activeTab]);

  // Mark all unread alerts as read automatically
  useEffect(() => {
    const markAllRead = async () => {
      try {
        await apiRequest(Endpoints.dashboard.markRead, {
          method: 'POST',
          body: { all: true },
        });
      } catch (e) {
        console.error('Failed to mark alerts as read', e);
      }
    };
    
    // Mark as read after 1.5s delay so users can notice which ones were new
    const timer = setTimeout(() => {
      markAllRead();
    }, 1500);

    return () => clearTimeout(timer);
  }, [alerts]);

  // Real-time alerts handler
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel(`public:alerts:feed_user_id=eq.${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'alerts',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const newAlert = payload.new as any;
          
          // Prepend new alert to list if it matches active tab or tab is 'all'
          if (activeTab === 'all' || activeTab === newAlert.alert_type) {
            const formattedAlert: AlertData = {
              id: newAlert.id,
              alert_type: newAlert.alert_type,
              location_lat: newAlert.location_lat,
              location_lng: newAlert.location_lng,
              maps_url: newAlert.location_lat ? `https://www.google.com/maps?q=${newAlert.location_lat},${newAlert.location_lng}` : null,
              stranger_note: newAlert.stranger_note,
              stranger_phone: newAlert.stranger_phone,
              stranger_ip: newAlert.stranger_ip,
              is_read: false,
              created_at: newAlert.created_at,
            };
            setAlerts((prev) => [formattedAlert, ...prev]);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, activeTab]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setPage(1);
    fetchAlerts(1, activeTab);
  }, [activeTab]);

  const loadMore = () => {
    if (hasMore && !loadingMore && !loading) {
      setLoadingMore(true);
      const nextPage = page + 1;
      setPage(nextPage);
      fetchAlerts(nextPage, activeTab, true);
    }
  };

  const renderFooter = () => {
    if (!loadingMore) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color={Colors.primary} />
      </View>
    );
  };

  const renderSkeletons = () => (
    <View style={styles.shimmerContainer}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Shimmer key={i} height={72} borderRadius={12} style={{ marginBottom: 8 }} />
      ))}
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Title */}
      <View style={styles.header}>
        <Text style={styles.title}>Emergency Alerts</Text>
      </View>

      {/* Filter Tabs Scroll */}
      <View style={styles.tabsContainer}>
        <FlatList
          data={FILTER_TABS}
          horizontal={true}
          showsHorizontalScrollIndicator={false}
          renderItem={({ item }) => {
            const isActive = activeTab === item.key;
            return (
              <TouchableOpacity
                onPress={() => setActiveTab(item.key)}
                style={[styles.tabBtn, isActive && styles.tabBtnActive]}
                activeOpacity={0.7}
              >
                <Text style={[styles.tabBtnText, isActive && styles.tabBtnTextActive]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          }}
          keyExtractor={(item) => item.key}
          contentContainerStyle={styles.tabsListContent}
        />
      </View>

      {/* Main List */}
      {loading ? (
        renderSkeletons()
      ) : (
        <FlatList
          data={alerts}
          renderItem={({ item }) => <AlertFeedItem alert={item} />}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
          }
          onEndReached={loadMore}
          onEndReachedThreshold={0.3}
          ListFooterComponent={renderFooter}
          ListEmptyComponent={
            <EmptyState
              Icon={Bell}
              title="No alerts yet"
              description="Your QR sticker activity will appear here when someone scans it."
              style={styles.emptyState}
            />
          }
          contentContainerStyle={styles.listContent}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bgSubtle,
  },
  header: {
    backgroundColor: Colors.bgBase,
    paddingHorizontal: Spacing[6],
    paddingTop: 18,
    paddingBottom: 12,
  },
  title: {
    fontSize: Typography.h2.fontSize,
    lineHeight: Typography.h2.lineHeight,
    fontFamily: Typography.h2.fontFamily,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  tabsContainer: {
    backgroundColor: Colors.bgBase,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    paddingBottom: 12,
  },
  tabsListContent: {
    paddingHorizontal: Spacing[6],
    gap: 8,
  },
  tabBtn: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: Radius.full,
    backgroundColor: Colors.bgMuted,
  },
  tabBtnActive: {
    backgroundColor: Colors.primary,
  },
  tabBtnText: {
    fontSize: Typography.small.fontSize,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  tabBtnTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  listContent: {
    padding: Spacing[4],
    flexGrow: 1,
  },
  footerLoader: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  shimmerContainer: {
    padding: Spacing[4],
  },
  emptyState: {
    marginTop: 40,
    backgroundColor: 'transparent',
  },
});
