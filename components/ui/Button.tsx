import React from 'react';
import { StyleSheet, Text, ActivityIndicator, Pressable, ViewStyle, TextStyle } from 'react-native';
import { Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { Radius } from '../../constants/spacing';

type ButtonVariant = 'primary' | 'secondary' | 'message' | 'callback' | 'location' | 'danger' | 'ghost';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  iconLeft?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  style,
  textStyle,
  iconLeft,
}) => {
  const isButtonDisabled = disabled || loading;

  const getVariantStyles = (): { container: ViewStyle; text: TextStyle } => {
    switch (variant) {
      case 'secondary':
        return {
          container: styles.secondaryContainer,
          text: styles.secondaryText,
        };
      case 'message':
        return {
          container: styles.messageContainer,
          text: styles.messageText,
        };
      case 'callback':
        return {
          container: styles.callbackContainer,
          text: styles.callbackText,
        };
      case 'location':
        return {
          container: styles.locationContainer,
          text: styles.locationText,
        };
      case 'danger':
        return {
          container: styles.dangerContainer,
          text: styles.dangerText,
        };
      case 'ghost':
        return {
          container: styles.ghostContainer,
          text: styles.ghostText,
        };
      case 'primary':
      default:
        return {
          container: styles.primaryContainer,
          text: styles.primaryText,
        };
    }
  };

  const vStyles = getVariantStyles();

  return (
    <Pressable
      onPress={onPress}
      disabled={isButtonDisabled}
      style={({ pressed }) => [
        styles.baseContainer,
        vStyles.container,
        isButtonDisabled && variant === 'primary' && styles.primaryDisabled,
        isButtonDisabled && variant !== 'primary' && styles.otherDisabled,
        pressed && !isButtonDisabled && styles.pressedScale,
        pressed && !isButtonDisabled && variant === 'primary' && styles.primaryPressed,
        pressed && !isButtonDisabled && variant === 'secondary' && styles.secondaryPressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator 
          size="small" 
          color={variant === 'secondary' || variant === 'ghost' ? Colors.primary : '#FFFFFF'} 
        />
      ) : (
        <>
          {iconLeft && <React.Fragment>{iconLeft}</React.Fragment>}
          <Text 
            style={[
              styles.baseText, 
              vStyles.text, 
              isButtonDisabled && styles.disabledText,
              iconLeft && { marginLeft: 8 },
              textStyle
            ]}
          >
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  baseContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    borderRadius: Radius.md,
    width: '100%',
  },
  baseText: {
    fontSize: Typography.bodyBold.fontSize,
    lineHeight: Typography.bodyBold.lineHeight,
    fontFamily: Typography.bodyBold.fontFamily,
    fontWeight: '600',
  },
  pressedScale: {
    transform: [{ scale: 0.97 }],
  },
  
  // ── Primary ─────────────────────────────────────────────────────────
  primaryContainer: {
    backgroundColor: Colors.primary,
    height: 52,
  },
  primaryText: {
    color: '#FFFFFF',
  },
  primaryPressed: {
    backgroundColor: Colors.primaryHover,
  },
  primaryDisabled: {
    backgroundColor: Colors.primaryLight,
  },

  // ── Secondary ───────────────────────────────────────────────────────
  secondaryContainer: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.border,
    height: 52,
  },
  secondaryText: {
    color: Colors.textPrimary,
  },
  secondaryPressed: {
    backgroundColor: Colors.bgSubtle,
    borderColor: Colors.borderStrong,
  },

  // ── Message ─────────────────────────────────────────────────────────
  messageContainer: {
    backgroundColor: Colors.message,
    height: 48,
  },
  messageText: {
    color: '#FFFFFF',
  },

  // ── Callback ────────────────────────────────────────────────────────
  callbackContainer: {
    backgroundColor: Colors.callback,
    height: 48,
  },
  callbackText: {
    color: '#FFFFFF',
  },

  // ── Location ────────────────────────────────────────────────────────
  locationContainer: {
    backgroundColor: Colors.location,
    height: 48,
  },
  locationText: {
    color: '#FFFFFF',
  },

  // ── Danger ──────────────────────────────────────────────────────────
  dangerContainer: {
    backgroundColor: Colors.danger,
    height: 48,
  },
  dangerText: {
    color: '#FFFFFF',
  },

  // ── Ghost ───────────────────────────────────────────────────────────
  ghostContainer: {
    backgroundColor: 'transparent',
    height: 48,
  },
  ghostText: {
    color: Colors.primary,
  },

  // ── Shared Disabled ─────────────────────────────────────────────────
  otherDisabled: {
    opacity: 0.5,
  },
  disabledText: {
    color: Colors.textTertiary,
  },
});
