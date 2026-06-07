// app/(app)/settings.tsx
import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Linking, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, Shield, FileText, Info, LogOut, ChevronRight } from 'lucide-react-native';

import { useAuthStore } from '../../stores/authStore';
import { useUIStore } from '../../stores/uiStore';
import { Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { Spacing, Radius } from '../../constants/spacing';
import { Card } from '../../components/ui/Card';
import { Divider } from '../../components/ui/Divider';

export default function SettingsScreen() {
  const router = useRouter();
  const { logout } = useAuthStore();
  const { showToast } = useUIStore();

  const handleLogout = async () => {
    try {
      await logout();
      showToast('Logged out successfully', 'success');
      router.replace('/(auth)/login');
    } catch (e) {
      showToast('Logout failed', 'danger');
    }
  };

  const openURL = (url: string) => {
    Linking.openURL(url).catch(() => {
      showToast('Could not open page', 'danger');
    });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Settings</Text>

      {/* Main Settings Card */}
      <Card style={styles.card}>
        {/* Notifications Mock */}
        <TouchableOpacity 
          onPress={() => showToast('Push notification controls are managed in your device Settings.', 'info')} 
          style={styles.settingRow}
          activeOpacity={0.6}
        >
          <View style={styles.iconCircle}>
            <Bell size={18} color={Colors.primary} />
          </View>
          <View style={styles.infoCol}>
            <Text style={styles.rowTitle}>Notifications</Text>
            <Text style={styles.rowSub}>Alert sound and channel preferences</Text>
          </View>
          <ChevronRight size={16} color={Colors.textTertiary} />
        </TouchableOpacity>

        <Divider style={{ marginVertical: 12 }} />

        {/* Privacy Policy */}
        <TouchableOpacity 
          onPress={() => openURL('https://safepulse.app/privacy')} 
          style={styles.settingRow}
          activeOpacity={0.6}
        >
          <View style={[styles.iconCircle, styles.tealBg]}>
            <Shield size={18} color={Colors.message} />
          </View>
          <View style={styles.infoCol}>
            <Text style={styles.rowTitle}>Privacy Policy</Text>
            <Text style={styles.rowSub}>How we encrypt and protect your PII</Text>
          </View>
          <ChevronRight size={16} color={Colors.textTertiary} />
        </TouchableOpacity>

        <Divider style={{ marginVertical: 12 }} />

        {/* Terms of Service */}
        <TouchableOpacity 
          onPress={() => openURL('https://safepulse.app/terms')} 
          style={styles.settingRow}
          activeOpacity={0.6}
        >
          <View style={[styles.iconCircle, styles.amberBg]}>
            <FileText size={18} color={Colors.location} />
          </View>
          <View style={styles.infoCol}>
            <Text style={styles.rowTitle}>Terms of Service</Text>
            <Text style={styles.rowSub}>Rules and licensing details</Text>
          </View>
          <ChevronRight size={16} color={Colors.textTertiary} />
        </TouchableOpacity>

        <Divider style={{ marginVertical: 12 }} />

        {/* Version */}
        <View style={styles.settingRow}>
          <View style={[styles.iconCircle, styles.mutedBg]}>
            <Info size={18} color={Colors.textSecondary} />
          </View>
          <View style={styles.infoCol}>
            <Text style={styles.rowTitle}>App Version</Text>
            <Text style={styles.rowSub}>Latest build patch version</Text>
          </View>
          <Text style={styles.versionNumber}>1.0.0</Text>
        </View>
      </Card>

      {/* Log Out Button */}
      <View style={styles.footerContainer}>
        <TouchableOpacity 
          onPress={handleLogout} 
          style={styles.logoutBtn}
          activeOpacity={0.7}
        >
          <LogOut size={20} color={Colors.danger} style={{ marginRight: 8 }} />
          <Text style={styles.logoutBtnText}>Log Out of SafePulse</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: Spacing[6],
    backgroundColor: Colors.bgSubtle,
  },
  title: {
    fontSize: Typography.h2.fontSize,
    lineHeight: Typography.h2.lineHeight,
    fontFamily: Typography.h2.fontFamily,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 24,
  },
  card: {
    backgroundColor: '#FFFFFF',
    padding: Spacing[4],
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  tealBg: {
    backgroundColor: Colors.messageLight,
  },
  amberBg: {
    backgroundColor: Colors.locationLight,
  },
  mutedBg: {
    backgroundColor: Colors.bgMuted,
  },
  infoCol: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  rowSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  versionNumber: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textTertiary,
  },
  footerContainer: {
    marginTop: 32,
    alignItems: 'center',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 52,
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.dangerLight,
    borderRadius: Radius.md,
  },
  logoutBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.danger,
  },
});
