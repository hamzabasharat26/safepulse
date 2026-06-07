// app/(auth)/signup.tsx
import React, { useState, useRef } from 'react';
import { StyleSheet, View, Text, ScrollView, Animated, TouchableOpacity, TextInput, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { User, Mail, Lock, ShieldAlert, ArrowLeft } from 'lucide-react-native';
import { useAuthStore } from '../../stores/authStore';
import { useUIStore } from '../../stores/uiStore';
import { Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { Spacing, Radius } from '../../constants/spacing';
import { Endpoints } from '../../constants/endpoints';
import { apiRequest } from '../../lib/api';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';

export default function Signup() {
  const router = useRouter();
  const { login: setAuth } = useAuthStore();
  const { showToast } = useUIStore();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // Step 1 Inputs
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [nameError, setNameError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  // Step 2 Inputs
  const [bloodGroup, setBloodGroup] = useState('Unknown');
  const [medicalNotes, setMedicalNotes] = useState('');
  const [showBloodPicker, setShowBloodPicker] = useState(false);

  // Submit button shake animation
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

  const getPasswordStrength = (pass: string) => {
    if (!pass) return 0;
    let score = 0;
    if (pass.length >= 1) score = 1;
    if (pass.length >= 6) score = 2;
    if (pass.length >= 8 && /[A-Z]/.test(pass) && /[0-9]/.test(pass)) score = 3;
    if (pass.length >= 10 && /[^A-Za-z0-9]/.test(pass)) score = 4;
    return score;
  };

  const strengthScore = getPasswordStrength(password);

  const getStrengthConfig = (score: number) => {
    switch (score) {
      case 1:
        return { label: 'Weak', color: Colors.danger, count: 1 };
      case 2:
        return { label: 'Fair', color: Colors.warning, count: 2 };
      case 3:
        return { label: 'Good', color: Colors.primary, count: 3 };
      case 4:
        return { label: 'Strong', color: Colors.success, count: 4 };
      default:
        return { label: '', color: Colors.border, count: 0 };
    }
  };

  const strengthConfig = getStrengthConfig(strengthScore);

  const handleNext = () => {
    setNameError(null);
    setEmailError(null);
    setPasswordError(null);
    setConfirmError(null);

    let hasError = false;

    if (!name.trim()) {
      setNameError('Full name is required');
      hasError = true;
    }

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
    } else if (password.length < 6) {
      setPasswordError('Password must be at least 6 characters');
      hasError = true;
    }

    if (password !== confirmPassword) {
      setConfirmError('Passwords do not match');
      hasError = true;
    }

    if (hasError) {
      triggerShake();
      return;
    }

    setStep(2);
  };

  const handleSignup = async () => {
    setLoading(true);

    try {
      const response = await apiRequest(Endpoints.auth.signup, {
        method: 'POST',
        body: {
          name: name.trim(),
          email: email.trim(),
          password,
          blood_group: bloodGroup,
          medical_notes: medicalNotes.trim(),
        },
      });

      const { access_token, user } = response.data;
      await setAuth(access_token, user);
      showToast('Your SafePulse card is ready!', 'success');
      router.replace('/(app)');
    } catch (err: any) {
      triggerShake();
      if (err.message && err.message.toLowerCase().includes('already registered')) {
        setEmailError('Email address is already in use');
        setStep(1);
      }
    } finally {
      setLoading(false);
    }
  };

  const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-', 'Unknown'];

  return (
    <ScrollView 
      contentContainerStyle={styles.scrollContainer}
      keyboardShouldPersistTaps="handled"
      bounces={false}
    >
      <View style={styles.formCard}>
        {/* Step dots */}
        <View style={styles.dotsContainer}>
          <View style={[styles.dot, step === 1 ? styles.dotActive : styles.dotInactive]} />
          <View style={[styles.dot, step === 2 ? styles.dotActive : styles.dotInactive]} />
        </View>

        {step === 1 ? (
          // STEP 1 — PERSONAL INFO
          <View>
            <Text style={styles.h2}>Create your card</Text>
            <Text style={styles.body}>Set up your SafePulse emergency card</Text>

            <View style={styles.fieldsContainer}>
              <Input
                label="Full Name"
                placeholder="John Doe"
                value={name}
                onChangeText={(t) => { setName(t); setNameError(null); }}
                error={nameError}
                autoCorrect={false}
                iconLeft={<User size={20} color={Colors.textTertiary} />}
              />

              <Input
                label="Email"
                placeholder="name@example.com"
                value={email}
                onChangeText={(t) => { setEmail(t); setEmailError(null); }}
                error={emailError}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                iconLeft={<Mail size={20} color={Colors.textTertiary} />}
              />

              <Input
                label="Password"
                placeholder="••••••••"
                value={password}
                onChangeText={(t) => { setPassword(t); setPasswordError(null); }}
                error={passwordError}
                secureTextEntry={true}
                autoCapitalize="none"
                autoCorrect={false}
                iconLeft={<Lock size={20} color={Colors.textTertiary} />}
              />

              {/* Password strength bar */}
              {password.length > 0 && (
                <View style={styles.strengthContainer}>
                  <View style={styles.strengthRow}>
                    {[1, 2, 3, 4].map((index) => {
                      const isActive = index <= strengthConfig.count;
                      return (
                        <View 
                          key={index} 
                          style={[
                            styles.strengthSegment,
                            { backgroundColor: isActive ? strengthConfig.color : Colors.border }
                          ]} 
                        />
                      );
                    })}
                  </View>
                  <Text style={[styles.strengthText, { color: strengthConfig.color }]}>
                    Password is {strengthConfig.label}
                  </Text>
                </View>
              )}

              <Input
                label="Confirm Password"
                placeholder="••••••••"
                value={confirmPassword}
                onChangeText={(t) => { setConfirmPassword(t); setConfirmError(null); }}
                error={confirmError}
                secureTextEntry={true}
                autoCapitalize="none"
                autoCorrect={false}
                iconLeft={<Lock size={20} color={Colors.textTertiary} />}
              />

              <Animated.View style={{ transform: [{ translateX: shakeAnim }], marginTop: Spacing[4] }}>
                <Button label="Next Step" onPress={handleNext} />
              </Animated.View>

              <View style={styles.footerRow}>
                <Text style={styles.footerLabel}>Already have an account? </Text>
                <TouchableOpacity onPress={() => router.push('/(auth)/login')} activeOpacity={0.6}>
                  <Text style={styles.loginLink}>Log In</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ) : (
          // STEP 2 — MEDICAL INFO
          <View>
            <TouchableOpacity onPress={() => setStep(1)} style={styles.backBtn} activeOpacity={0.6}>
              <ArrowLeft size={20} color={Colors.primary} />
              <Text style={styles.backBtnText}>Back to details</Text>
            </TouchableOpacity>

            <Text style={[styles.h2, { marginTop: 12 }]}>Medical details</Text>
            <Text style={styles.body}>Helps first responders understand your needs</Text>

            <View style={styles.fieldsContainer}>
              {/* Blood group selection dropdown */}
              <Text style={styles.customLabel}>Blood Group</Text>
              <TouchableOpacity 
                onPress={() => setShowBloodPicker(!showBloodPicker)}
                style={styles.pickerTrigger}
                activeOpacity={0.7}
              >
                <Text style={styles.pickerTriggerText}>{bloodGroup}</Text>
              </TouchableOpacity>

              {showBloodPicker && (
                <View style={styles.dropdownList}>
                  {BLOOD_GROUPS.map((group) => (
                    <TouchableOpacity
                      key={group}
                      onPress={() => { setBloodGroup(group); setShowBloodPicker(false); }}
                      style={[
                        styles.dropdownItem,
                        bloodGroup === group && styles.dropdownItemActive
                      ]}
                      activeOpacity={0.7}
                    >
                      <Text 
                        style={[
                          styles.dropdownItemText,
                          bloodGroup === group && styles.dropdownItemTextActive
                        ]}
                      >
                        {group}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {/* Medical notes multiline input */}
              <View style={{ marginTop: Spacing[4] }}>
                <View style={styles.notesHeader}>
                  <Text style={styles.customLabel}>Medical Notes</Text>
                  <Text style={styles.counterText}>{medicalNotes.length}/500</Text>
                </View>
                <View style={styles.textareaWrapper}>
                  <TextInput
                    style={styles.textarea}
                    placeholder="e.g. Diabetic. Allergic to penicillin. Wearing pacemaker."
                    placeholderTextColor={Colors.textTertiary}
                    multiline={true}
                    maxLength={500}
                    value={medicalNotes}
                    onChangeText={setMedicalNotes}
                  />
                </View>
              </View>

              <Animated.View style={{ transform: [{ translateX: shakeAnim }], marginTop: Spacing[8] }}>
                <Button 
                  label="Create Account" 
                  onPress={handleSignup} 
                  loading={loading}
                />
              </Animated.View>
            </View>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    flexGrow: 1,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing[5],
  },
  formCard: {
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
  },
  dotsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
  },
  dot: {
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
  },
  dotActive: {
    width: 24,
    backgroundColor: Colors.primary,
  },
  dotInactive: {
    width: 8,
    backgroundColor: Colors.borderStrong,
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
  strengthContainer: {
    marginTop: -8,
    marginBottom: 16,
  },
  strengthRow: {
    flexDirection: 'row',
    height: 4,
    gap: 4,
    marginBottom: 4,
  },
  strengthSegment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  strengthText: {
    fontSize: Typography.tiny.fontSize,
    fontWeight: '600',
    fontFamily: Typography.tiny.fontFamily,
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
  loginLink: {
    fontSize: Typography.bodyBold.fontSize,
    color: Colors.primary,
    fontFamily: Typography.bodyBold.fontFamily,
    fontWeight: '600',
  },
  // Step 2 styles
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  backBtnText: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: '600',
    marginLeft: 8,
  },
  customLabel: {
    fontSize: Typography.label.fontSize,
    lineHeight: Typography.label.lineHeight,
    fontFamily: Typography.label.fontFamily,
    color: Colors.textSecondary,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  pickerTrigger: {
    height: 52,
    backgroundColor: Colors.bgSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    justifyContent: 'center',
    paddingHorizontal: Spacing[4],
  },
  pickerTriggerText: {
    color: Colors.textPrimary,
    fontSize: Typography.body.fontSize,
    fontFamily: Typography.body.fontFamily,
  },
  dropdownList: {
    backgroundColor: Colors.bgBase,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    marginTop: 4,
    maxHeight: 200,
    overflow: 'scroll',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
      web: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
      }
    }),
  },
  dropdownItem: {
    height: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  dropdownItemActive: {
    backgroundColor: Colors.primaryLight,
  },
  dropdownItemText: {
    fontSize: Typography.body.fontSize,
    color: Colors.textSecondary,
  },
  dropdownItemTextActive: {
    color: Colors.primary,
    fontWeight: '600',
  },
  notesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  counterText: {
    fontSize: Typography.tiny.fontSize,
    color: Colors.textTertiary,
  },
  textareaWrapper: {
    backgroundColor: Colors.bgSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing[4],
    paddingVertical: 12,
  },
  textarea: {
    minHeight: 100,
    color: Colors.textPrimary,
    fontSize: Typography.body.fontSize,
    fontFamily: Typography.body.fontFamily,
    textAlignVertical: 'top', // ensures text starts at top on Android
    padding: 0,
  },
});
