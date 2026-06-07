import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Animated } from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Home, Bell, QrCode, Users, User } from 'lucide-react-native';
import { Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { Spacing } from '../../constants/spacing';

const NAV_ITEMS = [
  { path: '/', label: 'Home', Icon: Home },
  { path: '/alerts', label: 'Alerts', Icon: Bell },
  { path: '/qr', label: 'QR', Icon: QrCode },
  { path: '/contacts', label: 'Contacts', Icon: Users },
  { path: '/profile', label: 'Profile', Icon: User },
];

export const BottomNav: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  const handlePress = (path: string) => {
    router.replace(path as any);
  };

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, Spacing[2]) }]}>
      <View style={styles.navRow}>
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.path;
          
          return (
            <TouchableOpacity
              key={item.path}
              onPress={() => handlePress(item.path)}
              style={styles.navItem}
              activeOpacity={0.7}
            >
              <View style={[styles.iconContainer, isActive && styles.activeIconContainer]}>
                <item.Icon 
                  size={20} 
                  color={isActive ? '#7C3AED' : Colors.textTertiary} 
                  strokeWidth={isActive ? 2.5 : 2}
                />
              </View>
              <Text style={[styles.label, isActive && styles.activeLabel]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.bgBase,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    height: 64,
    justifyContent: 'center',
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    height: '100%',
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    height: '100%',
  },
  iconContainer: {
    height: 32,
    width: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeIconContainer: {
    backgroundColor: '#F5F3FF',
    borderRadius: 16,
  },
  label: {
    fontSize: Typography.tiny.fontSize,
    lineHeight: Typography.tiny.lineHeight,
    fontFamily: Typography.tiny.fontFamily,
    color: Colors.textTertiary,
    marginTop: 4,
  },
  activeLabel: {
    color: '#7C3AED',
    fontWeight: '600',
  },
});
