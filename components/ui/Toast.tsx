import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, Animated, Pressable, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckCircle, AlertTriangle, AlertCircle, Info } from 'lucide-react-native';
import { useUIStore } from '../../stores/uiStore';
import { Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { Radius, Spacing } from '../../constants/spacing';

export const Toast: React.FC = () => {
  const { toast, hideToast } = useUIStore();
  const insets = useSafeAreaInsets();
  const slideAnim = useRef(new Animated.Value(-150)).current;

  useEffect(() => {
    if (toast.visible) {
      // Slide Down
      Animated.spring(slideAnim, {
        toValue: Platform.OS === 'ios' ? insets.top + 10 : 20,
        useNativeDriver: true,
        bounciness: 8,
      }).start();

      // Auto Dismiss after 3s
      const timer = setTimeout(() => {
        handleDismiss();
      }, 3500);

      return () => clearTimeout(timer);
    } else {
      slideAnim.setValue(-150);
    }
  }, [toast.visible]);

  const handleDismiss = () => {
    Animated.timing(slideAnim, {
      toValue: -150,
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      hideToast();
    });
  };

  if (!toast.visible) return null;

  const getToastStyle = () => {
    switch (toast.type) {
      case 'success':
        return {
          bg: Colors.successLight,
          border: Colors.success,
          text: Colors.successDark || '#047857',
          Icon: CheckCircle,
        };
      case 'danger':
        return {
          bg: Colors.dangerLight,
          border: Colors.danger,
          text: Colors.dangerDark || '#B91C1C',
          Icon: AlertCircle,
        };
      case 'warning':
        return {
          bg: Colors.warningLight,
          border: Colors.warning,
          text: Colors.locationDark || '#B45309',
          Icon: AlertTriangle,
        };
      case 'info':
      default:
        return {
          bg: Colors.primaryLight,
          border: Colors.primary,
          text: Colors.primaryDark || '#1E3A8A',
          Icon: Info,
        };
    }
  };

  const styleConfig = getToastStyle();

  return (
    <Animated.View 
      style={[
        styles.toastWrapper, 
        { 
          transform: [{ translateY: slideAnim }],
          backgroundColor: styleConfig.bg,
          borderLeftColor: styleConfig.border
        }
      ]}
    >
      <Pressable onPress={handleDismiss} style={styles.pressArea}>
        <styleConfig.Icon size={20} color={styleConfig.border} style={styles.icon} />
        <Text style={[styles.message, { color: styleConfig.text }]}>
          {toast.message}
        </Text>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  toastWrapper: {
    position: 'absolute',
    left: 20,
    right: 20,
    zIndex: 9999,
    borderLeftWidth: 4,
    borderRadius: Radius.md,
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 10,
      },
      android: {
        elevation: 6,
      },
      web: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 10,
        position: 'fixed',
        top: 20,
        left: '50%',
        right: 'auto',
        transform: [{ translateX: '-50%' }],
        width: 400,
        maxWidth: '90%',
      }
    }),
  },
  pressArea: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  icon: {
    marginRight: Spacing[3],
  },
  message: {
    flex: 1,
    fontSize: Typography.bodyBold.fontSize,
    lineHeight: Typography.bodyBold.lineHeight,
    fontFamily: Typography.bodyBold.fontFamily,
    fontWeight: '600',
  },
});
