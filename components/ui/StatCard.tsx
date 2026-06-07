import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { Radius, Spacing } from '../../constants/spacing';
import { Shadows } from '../../constants/shadows';

type StatType = 'scan' | 'message' | 'callback' | 'location';

interface StatCardProps {
  value: number;
  label: string;
  type: StatType;
  subtitle?: string;
}

export const StatCard: React.FC<StatCardProps> = ({ value, label, type, subtitle }) => {
  const getTheme = () => {
    switch (type) {
      case 'message':
        return { color: '#0D9488' }; // teal
      case 'callback':
        return { color: '#D97706' }; // amber
      case 'location':
        return { color: '#7C3AED' }; // purple
      case 'scan':
      default:
        return { color: '#1D4ED8' }; // blue
    }
  };

  const theme = getTheme();

  // Format value with leading zero for single digits
  const displayValue = value < 10 ? `0${value}` : `${value}`;

  return (
    <View style={styles.card}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.bottomRow}>
        <Text style={styles.number}>{displayValue}</Text>
        {subtitle && (
          <Text style={[styles.trendText, { color: theme.color }]}>{subtitle}</Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.bgBase,
    borderRadius: Radius.lg,
    paddingVertical: Spacing[3],
    paddingHorizontal: Spacing[4],
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  label: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '600',
    marginBottom: 4,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  number: {
    fontSize: Typography.display.fontSize,
    lineHeight: Typography.display.lineHeight,
    fontFamily: Typography.display.fontFamily,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  trendText: {
    fontSize: 11,
    fontWeight: '600',
    fontFamily: Typography.smallBold.fontFamily,
  },
});
