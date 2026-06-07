import React, { useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Platform } from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import { Home, Bell, QrCode, Users, User, Settings, ShieldAlert } from 'lucide-react-native';
import { Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { Spacing, Radius } from '../../constants/spacing';

const NAV_ITEMS = [
  { path: '/', label: 'Dashboard', Icon: Home },
  { path: '/alerts', label: 'Alerts', Icon: Bell },
  { path: '/qr', label: 'QR Sticker', Icon: QrCode },
  { path: '/contacts', label: 'Emergency Contacts', Icon: Users },
  { path: '/profile', label: 'My Profile', Icon: User },
];

export const SidebarNav: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const [hoveredPath, setHoveredPath] = useState<string | null>(null);

  const handlePress = (path: string) => {
    router.replace(path as any);
  };

  return (
    <View style={styles.container}>
      {/* Brand Section */}
      <View style={styles.brandContainer}>
        <View style={styles.logoCircle}>
          <ShieldAlert size={20} color="#FFFFFF" strokeWidth={2.5} />
        </View>
        <Text style={styles.brandText}>SafePulse</Text>
      </View>

      {/* Nav List */}
      <View style={styles.navList}>
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.path;
          const isHovered = hoveredPath === item.path;
          
          return (
            <TouchableOpacity
              key={item.path}
              onPress={() => handlePress(item.path)}
              onMouseEnter={Platform.OS === 'web' ? () => setHoveredPath(item.path) : undefined}
              onMouseLeave={Platform.OS === 'web' ? () => setHoveredPath(null) : undefined}
              style={[
                styles.navItem,
                isActive && styles.activeItem,
                !isActive && isHovered && styles.hoveredItem
              ]}
              activeOpacity={0.8}
            >
              {isActive && <View style={styles.leftAccent} />}
              <item.Icon 
                size={20} 
                color={isActive ? Colors.primary : (isHovered ? Colors.textSecondary : Colors.textTertiary)} 
                style={styles.icon}
              />
              <Text 
                style={[
                  styles.label, 
                  isActive && styles.activeLabel,
                  !isActive && isHovered && styles.hoveredLabel
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Pinned Bottom Settings */}
      <View style={styles.footer}>
        <View style={styles.divider} />
        <TouchableOpacity
          onPress={() => handlePress('/settings')}
          onMouseEnter={Platform.OS === 'web' ? () => setHoveredPath('/settings') : undefined}
          onMouseLeave={Platform.OS === 'web' ? () => setHoveredPath(null) : undefined}
          style={[
            styles.navItem,
            pathname === '/settings' && styles.activeItem,
            pathname !== '/settings' && hoveredPath === '/settings' && styles.hoveredItem
          ]}
          activeOpacity={0.8}
        >
          {pathname === '/settings' && <View style={styles.leftAccent} />}
          <Settings 
            size={20} 
            color={pathname === '/settings' ? Colors.primary : (hoveredPath === '/settings' ? Colors.textSecondary : Colors.textTertiary)} 
            style={styles.icon}
          />
          <Text 
            style={[
              styles.label, 
              pathname === '/settings' && styles.activeLabel,
              pathname !== '/settings' && hoveredPath === '/settings' && styles.hoveredLabel
            ]}
          >
            Settings
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: 240,
    height: '100%',
    backgroundColor: Colors.bgBase,
    borderRightWidth: 1,
    borderRightColor: Colors.border,
    paddingTop: 24,
    paddingBottom: 24,
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 32,
    marginBottom: 40,
  },
  logoCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  brandText: {
    fontSize: Typography.h3.fontSize,
    lineHeight: Typography.h3.lineHeight,
    fontFamily: Typography.h3.fontFamily,
    color: Colors.textPrimary,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  navList: {
    flex: 1,
    paddingHorizontal: 16,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    paddingHorizontal: 16,
    borderRadius: Radius.sm,
    marginBottom: 8,
    overflow: 'hidden',
  },
  activeItem: {
    backgroundColor: '#F0F4FF',
  },
  hoveredItem: {
    backgroundColor: Colors.bgSubtle,
  },
  leftAccent: {
    position: 'absolute',
    left: 0,
    top: 8,
    bottom: 8,
    width: 3,
    backgroundColor: Colors.primary,
    borderTopRightRadius: 2,
    borderBottomRightRadius: 2,
  },
  icon: {
    marginRight: 12,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.textTertiary,
  },
  activeLabel: {
    color: Colors.primary,
    fontWeight: '600',
  },
  hoveredLabel: {
    color: Colors.textSecondary,
  },
  footer: {
    paddingHorizontal: 16,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderLight,
    marginBottom: 16,
  },
});
