import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, ActivityIndicator, Animated, Easing } from 'react-native';
import { useRouter, Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { 
  useFonts, 
  PlusJakartaSans_400Regular, 
  PlusJakartaSans_600SemiBold, 
  PlusJakartaSans_700Bold 
} from '@expo-google-fonts/plus-jakarta-sans';
import { useAuthStore } from '../stores/authStore';
import { Toast } from '../components/ui/Toast';
import { Colors } from '../constants/colors';
import { Typography } from '../constants/typography';
import { ShieldCheck, Activity } from 'lucide-react-native';

export default function RootLayout() {
  const router = useRouter();
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });

  const { loadAuth, isAuthenticated, isLoading } = useAuthStore();
  const [showSplash, setShowSplash] = useState(true);

  // Pulse animation for the heartbeat icon
  const pulseAnim = React.useRef(new Animated.Value(1)).current;
  const fadeAnim = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Fade in splash
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start();

    // Heartbeat pulse loop
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.08, duration: 600, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 600, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1.08, duration: 600, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    ).start();
  }, []);

  // Step 1: Load authentication details from cache
  useEffect(() => {
    loadAuth();
  }, []);

  // Step 2: Show splash screen for exactly 1.8s, then route based on auth status
  useEffect(() => {
    if (fontsLoaded && !isLoading) {
      const timer = setTimeout(() => {
        setShowSplash(false);
        if (isAuthenticated) {
          router.replace('/(app)');
        } else {
          router.replace('/(auth)/login');
        }
      }, 1800); // 1.8s splash delay

      return () => clearTimeout(timer);
    }
  }, [fontsLoaded, isLoading, isAuthenticated]);

  return (
    <SafeAreaProvider>
      <Toast />
      <Stack screenOptions={{ headerShown: false }} />
      {(!fontsLoaded || isLoading || showSplash) && (
        <Animated.View style={[StyleSheet.absoluteFill, styles.splashContainer, { opacity: fadeAnim }]}>
          <View style={styles.splashContent}>
            {/* Pulse/Heartbeat Icon in Rounded Rectangle */}
            <Animated.View style={[styles.logoBox, { transform: [{ scale: pulseAnim }] }]}>
              <Activity size={44} color={Colors.primary} strokeWidth={2.5} />
            </Animated.View>

            <Text style={styles.brandName}>SafePulse</Text>

            <View style={styles.taglineRow}>
              <Text style={styles.taglineText}>SECURE</Text>
              <View style={styles.taglineDot} />
              <Text style={styles.taglineText}>RELIABLE</Text>
              <View style={styles.taglineDot} />
              <Text style={styles.taglineText}>EMERGENCY READY</Text>
            </View>
          </View>
          
          <View style={styles.splashFooter}>
            <View style={styles.footerRow}>
              <ShieldCheck size={14} color={Colors.textTertiary} style={{ marginRight: 6 }} />
              <Text style={styles.footerText}>Encrypted Health Protocol</Text>
            </View>
          </View>
        </Animated.View>
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashContent: {
    alignItems: 'center',
    marginTop: -40,
  },
  logoBox: {
    width: 88,
    height: 88,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  heartbeatContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
    width: 48,
  },
  hbLineLeft: {
    width: 10,
    height: 2.5,
    backgroundColor: Colors.primary,
    borderRadius: 1,
  },
  hbPeakUp: {
    width: 8,
    height: 20,
    borderLeftWidth: 2.5,
    borderTopWidth: 2.5,
    borderTopLeftRadius: 2,
    borderColor: Colors.primary,
    backgroundColor: 'transparent',
    transform: [{ translateY: -8 }],
  },
  hbPeakDown: {
    width: 8,
    height: 20,
    borderRightWidth: 2.5,
    borderBottomWidth: 2.5,
    borderBottomRightRadius: 2,
    borderColor: Colors.primary,
    backgroundColor: 'transparent',
    transform: [{ translateY: 8 }],
  },
  hbLineRight: {
    flex: 1,
    height: 2.5,
    backgroundColor: Colors.primary,
    borderRadius: 1,
  },
  brandName: {
    fontSize: 30,
    color: Colors.primaryDark,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  taglineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  taglineText: {
    fontSize: 10,
    color: Colors.textTertiary,
    fontWeight: '600',
    letterSpacing: 2,
  },
  taglineDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: Colors.textTertiary,
  },
  splashFooter: {
    position: 'absolute',
    bottom: 48,
    alignItems: 'center',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: Colors.textTertiary,
    fontWeight: '500',
    letterSpacing: 0.3,
  },
});
