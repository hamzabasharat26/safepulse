// app/(app)/_layout.tsx
import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Redirect } from 'expo-router';
import { useAuthStore } from '../../stores/authStore';
import { AdaptiveShell } from '../../components/navigation/AdaptiveShell';
import { Colors } from '../../constants/colors';

export default function AppLayout() {
  const { isAuthenticated, isLoading } = useAuthStore();

  // Show a clean loading state spinner during credential checks
  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFFFFF' }}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  // Redirect to login if user session is not found
  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  return <AdaptiveShell />;
}
