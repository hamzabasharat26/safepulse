import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Eye, EyeOff, Check, Lock, Send, Phone } from 'lucide-react-native';
import { Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { Spacing, Radius } from '../../constants/spacing';
import { CountdownText } from './CountdownText';

interface MaskableFieldProps {
  maskedValue: string;
  realValue?: string; // If present, the owner can reveal the field
  label: string;      // "Email" or "Phone"
  actionLabel: string; // "Send Message", "Request Callback"
  actionColor: string; // e.g. Colors.message, Colors.callback
  onAction: () => Promise<void> | void;
  revealDuration?: number; // default is 5000ms
  isLoading?: boolean;
  isSuccess?: boolean;
  onRevealPress?: () => void;
}

export const MaskableField: React.FC<MaskableFieldProps> = ({
  maskedValue,
  realValue,
  label,
  actionLabel,
  actionColor,
  onAction,
  revealDuration = 5000,
  isLoading = false,
  isSuccess = false,
  onRevealPress,
}) => {
  const [isRevealed, setIsRevealed] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const triggerHaptic = async (style: Haptics.ImpactFeedbackStyle) => {
    try {
      await Haptics.impactAsync(style);
    } catch (e) {
      // expo-haptics falls back silently on web/simulator
    }
  };

  const handleToggleReveal = async () => {
    if (isRevealed) {
      // Re-mask manually
      setIsRevealed(false);
      setCountdown(0);
      if (timerRef.current) clearTimeout(timerRef.current);
      if (intervalRef.current) clearInterval(intervalRef.current);
      await triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    } else {
      // Tap to reveal
      await triggerHaptic(Haptics.ImpactFeedbackStyle.Light);
      
      if (onRevealPress) {
        onRevealPress();
      }

      // If we don't have real value (e.g. stranger on public emergency card), 
      // toggle has no effect, we stay masked, but still show the effect
      if (!realValue) {
        // Just flash the masked state to prove it is intentionally locked
        setIsRevealed(false);
        return;
      }

      setIsRevealed(true);
      const seconds = Math.ceil(revealDuration / 1000);
      setCountdown(seconds);

      // Countdown interval
      if (intervalRef.current) clearInterval(intervalRef.current);
      let currentSec = seconds;
      intervalRef.current = setInterval(() => {
        currentSec -= 1;
        setCountdown(currentSec);
        if (currentSec <= 0) {
          if (intervalRef.current) clearInterval(intervalRef.current);
        }
      }, 1000);

      // Auto re-hide timeout
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(async () => {
        setIsRevealed(false);
        setCountdown(0);
        await triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
      }, revealDuration);
    }
  };

  const displayValue = isRevealed && realValue ? realValue : maskedValue;
  const isEmail = label.toLowerCase().includes('email');
  const isPhone = label.toLowerCase().includes('phone');

  return (
    <View style={styles.outerContainer}>
      <Text style={styles.label}>{label}</Text>
      
      <View style={styles.row}>
        {/* Input-like wrapper */}
        <View style={styles.inputWrapper}>
          <Text 
            style={[
              styles.valueText, 
              !isRevealed && styles.maskedColor
            ]}
            numberOfLines={1}
          >
            {displayValue}
          </Text>
          
          {realValue ? (
            <TouchableOpacity 
              onPress={handleToggleReveal} 
              style={styles.eyeBtn}
              activeOpacity={0.6}
            >
              {isRevealed ? (
                <Eye size={18} color={Colors.masked} />
              ) : (
                <EyeOff size={18} color={Colors.masked} />
              )}
            </TouchableOpacity>
          ) : (
            <TouchableOpacity 
              onPress={handleToggleReveal}
              activeOpacity={0.7}
              style={styles.eyeBtn}
            >
              <Lock size={15} color={Colors.masked} />
            </TouchableOpacity>
          )}
        </View>

        {/* Square Action Button next to it */}
        <TouchableOpacity
          onPress={onAction}
          disabled={isLoading || isSuccess}
          style={[
            styles.actionBtn,
            { backgroundColor: isSuccess ? Colors.success : actionColor },
            (isLoading || isSuccess) && styles.disabledBtn
          ]}
          activeOpacity={0.8}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : isSuccess ? (
            <Check size={18} color="#FFFFFF" strokeWidth={3} />
          ) : isEmail ? (
            <Send size={16} color="#FFFFFF" />
          ) : isPhone ? (
            <Phone size={16} color="#FFFFFF" />
          ) : (
            <Text style={styles.actionBtnText}>{actionLabel}</Text>
          )}
        </TouchableOpacity>
      </View>
      
      {countdown > 0 && <CountdownText seconds={countdown} />}
    </View>
  );
};

const styles = StyleSheet.create({
  outerContainer: {
    width: '100%',
    marginBottom: 4,
  },
  label: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '600',
    marginBottom: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  inputWrapper: {
    flex: 1,
    height: 48,
    backgroundColor: Colors.maskedBg,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  valueText: {
    fontSize: 14,
    color: Colors.textPrimary,
    fontFamily: Typography.body.fontFamily,
  },
  maskedColor: {
    color: Colors.masked,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  eyeBtn: {
    padding: 4,
    marginLeft: 8,
  },
  actionBtn: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  disabledBtn: {
    opacity: 0.9,
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
});
