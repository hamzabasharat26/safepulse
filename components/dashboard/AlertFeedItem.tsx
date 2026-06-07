// components/dashboard/AlertFeedItem.tsx
import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Linking, Platform } from 'react-native';
import { QrCode, MessageSquare, PhoneCall, MapPin, ExternalLink, Phone } from 'lucide-react-native';
import { Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { Radius, Spacing } from '../../constants/spacing';
import { Shadows } from '../../constants/shadows';

export interface AlertData {
  id: string;
  alert_type: 'scan' | 'message' | 'callback' | 'location';
  location_lat?: number | null;
  location_lng?: number | null;
  maps_url?: string | null;
  stranger_note?: string | null;
  stranger_phone?: string | null;
  stranger_ip?: string | null;
  is_read: boolean;
  created_at: string;
}

interface AlertFeedItemProps {
  alert: AlertData;
  onPress?: () => void;
}

export const AlertFeedItem: React.FC<AlertFeedItemProps> = ({ alert, onPress }) => {
  const getTheme = () => {
    switch (alert.alert_type) {
      case 'message':
        return {
          color: '#0D9488', // teal
          bg: '#F0FDFA',
          Icon: MessageSquare,
          title: 'Message from stranger',
          description: alert.stranger_note ? `"${alert.stranger_note}"` : '"I found your item near..."',
        };
      case 'callback':
        return {
          color: '#7C3AED', // purple
          bg: '#FAF5FF',
          Icon: PhoneCall,
          title: 'Callback Requested',
          description: alert.stranger_phone ? `Helper requested call to: ${alert.stranger_phone}` : 'Requested callback successfully',
        };
      case 'location':
        return {
          color: '#7C3AED', // purple
          bg: '#FAF5FF',
          Icon: MapPin,
          title: 'Location Verified',
          description: alert.stranger_note || 'Secure tag pinged successfully',
        };
      case 'scan':
      default:
        return {
          color: '#1D4ED8', // blue
          bg: '#EBF2FF',
          Icon: QrCode,
          title: 'New scan detected',
          description: alert.stranger_ip ? `San Francisco, CA • IP: ${alert.stranger_ip}` : 'San Francisco, CA • Main St.',
        };
    }
  };

  const theme = getTheme();
  
  const formatTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMins / 60);
      const diffDays = Math.floor(diffHours / 24);

      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      return `${diffDays}d ago`;
    } catch (e) {
      return '';
    }
  };

  const handlePhoneCall = () => {
    if (alert.stranger_phone) {
      Linking.openURL(`tel:${alert.stranger_phone}`);
    }
  };

  const handleOpenMaps = () => {
    if (alert.maps_url) {
      Linking.openURL(alert.maps_url);
    }
  };

  return (
    <TouchableOpacity 
      onPress={onPress}
      disabled={!onPress}
      style={[
        styles.container, 
        !alert.is_read && styles.unreadTint
      ]}
      activeOpacity={0.8}
    >
      <View style={styles.contentRow}>
        {/* Circle Type Badge */}
        <View style={[styles.iconCircle, { backgroundColor: theme.bg }]}>
          <theme.Icon size={18} color={theme.color} strokeWidth={2} />
        </View>

        {/* Text Area */}
        <View style={styles.textCol}>
          <View style={styles.titleRow}>
            <Text style={styles.titleText}>{theme.title}</Text>
            <Text style={styles.timeText}>{formatTime(alert.created_at)}</Text>
          </View>
          <Text style={styles.descText} numberOfLines={2}>{theme.description}</Text>
          
          {/* Custom Action Area based on alert type */}
          {alert.alert_type === 'callback' && alert.stranger_phone && (
            <TouchableOpacity 
              onPress={handlePhoneCall}
              style={styles.actionLinkRow}
              activeOpacity={0.6}
            >
              <Phone size={14} color={Colors.callback} style={styles.inlineIcon} />
              <Text style={[styles.actionLinkText, { color: Colors.callback }]}>
                Call helper back
              </Text>
            </TouchableOpacity>
          )}

          {alert.alert_type === 'location' && alert.maps_url && (
            <TouchableOpacity 
              onPress={handleOpenMaps}
              style={styles.actionLinkRow}
              activeOpacity={0.6}
            >
              <ExternalLink size={14} color={Colors.primary} style={styles.inlineIcon} />
              <Text style={[styles.actionLinkText, { color: Colors.primary }]}>
                Open in Maps →
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.bgBase,
    borderRadius: Radius.md,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    ...Shadows.card,
  },
  unreadTint: {
    backgroundColor: '#F8FAFF', // Subtle blue tint for unread items
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  textCol: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  titleText: {
    fontSize: 15,
    fontFamily: Typography.bodyBold.fontFamily,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  timeText: {
    fontSize: Typography.tiny.fontSize,
    fontFamily: Typography.tiny.fontFamily,
    color: Colors.textTertiary,
  },
  descText: {
    fontSize: 14,
    fontFamily: Typography.body.fontFamily,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  actionLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  inlineIcon: {
    marginRight: 6,
  },
  actionLinkText: {
    fontSize: Typography.smallBold.fontSize,
    fontFamily: Typography.smallBold.fontFamily,
    fontWeight: '600',
  },
});
