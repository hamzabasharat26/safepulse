// app/(auth)/login.tsx
import React, { useState, useRef } from 'react';
import { StyleSheet, View, Text, ScrollView, Animated, TouchableOpacity, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Mail, Lock, ShieldCheck, Activity } from 'lucide-react-native';
import { useAuthStore } from '../../stores/authStore';
import { useUIStore } from '../../stores/uiStore';
import { Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { Spacing, Radius } from '../../constants/spacing';
import { Endpoints } from '../../constants/endpoints';
import { apiRequest } from '../../lib/api';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';

export default function Login() {
  const router = useRouter();
  const { login: setAuth } = useAuthStore();
  const { showToast } = useUIStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Animated shake coordinates for the submit button
  const shakeAnim = useRef(new Animated.Value(0)).current;

  const triggerShake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 8, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -8, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 8, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -8, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 4, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -4, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  const handleLogin = async () => {
    // Reset errors
    setEmailError(null);
    setPasswordError(null);

    let hasError = false;

    // Basic Validation
    if (!email.trim()) {
      setEmailError('Email address is required');
      hasError = true;
    } else if (!email.includes('@')) {
      setEmailError('Please enter a valid email address');
      hasError = true;
    }

    if (!password) {
      setPasswordError('Password is required');
      hasError = true;
    }

    if (hasError) {
      triggerShake();
      return;
    }

    setLoading(true);

    try {
      const response = await apiRequest(Endpoints.auth.login, {
        method: 'POST',
        body: { email: email.trim(), password },
      });

      const { access_token, user } = response.data;
      
      // Save credentials and authenticate user
      await setAuth(access_token, user);
      showToast('Welcome back to SafePulse!', 'success');
      router.replace('/(app)');
    } catch (err: any) {
      triggerShake();
      // Error toast is handled globally in apiRequest, but we can set specific inputs
      if (err.message && err.message.toLowerCase().includes('password')) {
        setPasswordError('Incorrect password');
      } else if (err.message && err.message.toLowerCase().includes('email')) {
        setEmailError('Account not found');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = () => {
    showToast('Password recovery instructions sent to your email.', 'info');
  };

  return (
    <ScrollView 
      contentContainerStyle={styles.scrollContainer}
      keyboardShouldPersistTaps="handled"
      bounces={false}
    >
      <View style={styles.formCard}>
        {/* SafePulse Logo — matching splash design */}
        <View style={styles.logoContainer}>
          <View style={styles.logoBox}>
            <Activity size={28} color={Colors.primary} strokeWidth={2.5} />
          </View>
          <Text style={styles.logoText}>SafePulse</Text>
        </View>

        {/* Card Container with border */}
        <View style={styles.cardContainer}>
          {/* Text Headers */}
          <Text style={styles.h2}>Welcome back</Text>
          <Text style={styles.body}>Sign in to your SafePulse account</Text>
          
          <View style={styles.fieldsContainer}>
            {/* Email field */}
            <Input
              label="Email"
              placeholder="name@company.com"
              value={email}
              onChangeText={(t) => { setEmail(t); setEmailError(null); }}
              error={emailError}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              iconLeft={<Mail size={20} color={Colors.textTertiary} />}
            />

            {/* Password label with Forgot inline */}
            <View style={styles.passwordLabelRow}>
              <Text style={styles.passwordLabel}>PASSWORD</Text>
              <TouchableOpacity 
                onPress={handleForgotPassword} 
                activeOpacity={0.6}
              >
                <Text style={styles.forgotText}>Forgot password?</Text>
              </TouchableOpacity>
            </View>

            {/* Password field — custom label handled above */}
            <Input
              label=""
              placeholder="••••••••"
              value={password}
              onChangeText={(t) => { setPassword(t); setPasswordError(null); }}
              error={passwordError}
              secureTextEntry={true}
              autoCapitalize="none"
              autoCorrect={false}
              iconLeft={<Lock size={20} color={Colors.textTertiary} />}
            />

            {/* Action Button */}
            <Animated.View style={{ transform: [{ translateX: shakeAnim }], marginTop: Spacing[4] }}>
              <Button
                label="Log In"
                onPress={handleLogin}
                loading={loading}
              />
            </Animated.View>

            {/* Signup Navigate */}
            <View style={styles.footerRow}>
              <Text style={styles.footerLabel}>Don't have an account? </Text>
              <TouchableOpacity onPress={() => router.push('/(auth)/signup')} activeOpacity={0.6}>
                <Text style={styles.signUpLink}>Sign Up</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* HIPAA Badge */}
        <View style={styles.hipaaSection}>
          <View style={styles.hipaaBadge}>
            <ShieldCheck size={14} color={Colors.primary} style={{ marginRight: 6 }} />
            <Text style={styles.hipaaText}>HIPAA Compliant & Encrypted</Text>
          </View>
          <Text style={styles.termsText}>
            By logging in, you agree to our{' '}
            <Text style={styles.termsLink}>Terms of Service</Text>
            {' '}and{' '}
            <Text style={styles.termsLink}>Privacy Policy</Text>.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    flexGrow: 1,
    backgroundColor: '#F8FAFF',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing[5],
  },
  formCard: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    paddingTop: 16,
    marginBottom: 32,
  },
  logoBox: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  heartbeatContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 28,
    width: 32,
  },
  hbLineLeft: {
    width: 7,
    height: 2,
    backgroundColor: Colors.primary,
    borderRadius: 1,
  },
  hbPeakUp: {
    width: 6,
    height: 14,
    borderLeftWidth: 2,
    borderTopWidth: 2,
    borderTopLeftRadius: 1.5,
    borderColor: Colors.primary,
    backgroundColor: 'transparent',
    transform: [{ translateY: -6 }],
  },
  hbPeakDown: {
    width: 6,
    height: 14,
    borderRightWidth: 2,
    borderBottomWidth: 2,
    borderBottomRightRadius: 1.5,
    borderColor: Colors.primary,
    backgroundColor: 'transparent',
    transform: [{ translateY: 6 }],
  },
  hbLineRight: {
    flex: 1,
    height: 2,
    backgroundColor: Colors.primary,
    borderRadius: 1,
  },
  logoText: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.primary,
    letterSpacing: 0.5,
  },
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing[6],
    shadowColor: '#1D4ED8',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
  },
  h2: {
    fontSize: Typography.h2.fontSize,
    lineHeight: Typography.h2.lineHeight,
    fontFamily: Typography.h2.fontFamily,
    color: Colors.textPrimary,
    fontWeight: '700',
    textAlign: 'left',
  },
  body: {
    fontSize: Typography.body.fontSize,
    lineHeight: Typography.body.lineHeight,
    fontFamily: Typography.body.fontFamily,
    color: Colors.textSecondary,
    marginTop: 4,
    textAlign: 'left',
  },
  fieldsContainer: {
    marginTop: 28,
  },
  passwordLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  passwordLabel: {
    fontSize: Typography.label.fontSize,
    lineHeight: Typography.label.lineHeight,
    fontFamily: Typography.label.fontFamily,
    color: Colors.textSecondary,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  forgotText: {
    fontSize: Typography.small.fontSize,
    color: Colors.primary,
    fontFamily: Typography.small.fontFamily,
    fontWeight: '600',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
  },
  footerLabel: {
    fontSize: Typography.body.fontSize,
    color: Colors.textSecondary,
    fontFamily: Typography.body.fontFamily,
  },
  signUpLink: {
    fontSize: Typography.bodyBold.fontSize,
    color: Colors.primary,
    fontFamily: Typography.bodyBold.fontFamily,
    fontWeight: '600',
  },
  // HIPAA Section
  hipaaSection: {
    alignItems: 'center',
    marginTop: 24,
    paddingHorizontal: Spacing[4],
  },
  hipaaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  hipaaText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  termsText: {
    fontSize: 11,
    color: Colors.textTertiary,
    textAlign: 'center',
    lineHeight: 17,
  },
  termsLink: {
    color: Colors.primary,
    fontWeight: '600',
  },
});
