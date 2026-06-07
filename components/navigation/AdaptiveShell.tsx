import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Slot } from 'expo-router';
import { useResponsive } from '../../hooks/useResponsive';
import { BottomNav } from './BottomNav';
import { SidebarNav } from './SidebarNav';
import { Colors } from '../../constants/colors';

export const AdaptiveShell: React.FC = () => {
  const { isMobile } = useResponsive();

  return (
    <View style={styles.container}>
      {isMobile ? (
        <View style={styles.mobileContainer}>
          <View style={styles.content}>
            <Slot />
          </View>
          <BottomNav />
        </View>
      ) : (
        <View style={styles.desktopContainer}>
          <SidebarNav />
          <View style={styles.desktopContent}>
            <View style={styles.desktopMaxContainer}>
              <Slot />
            </View>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bgBase,
  },
  mobileContainer: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  desktopContainer: {
    flex: 1,
    flexDirection: 'row',
  },
  desktopContent: {
    flex: 1,
    backgroundColor: Colors.bgSubtle,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  desktopMaxContainer: {
    width: '100%',
    maxWidth: 1200,
    flex: 1,
    paddingHorizontal: 32,
    paddingVertical: 24,
  },
});
