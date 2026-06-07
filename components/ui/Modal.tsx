import React from 'react';
import { StyleSheet, View, Text, Modal as RNModal, TouchableOpacity, Pressable, Platform, ScrollView } from 'react-native';
import { X } from 'lucide-react-native';
import { Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { Radius, Spacing } from '../../constants/spacing';
import { Shadows } from '../../constants/shadows';
import { useResponsive } from '../../hooks/useResponsive';

interface ModalProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  visible,
  onClose,
  title,
  children,
}) => {
  const { isMobile } = useResponsive();

  return (
    <RNModal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable onPress={onClose} style={styles.overlay}>
        <View style={styles.container}>
          {isMobile ? (
            // Mobile Bottom Sheet
            <Pressable 
              onPress={(e) => e.stopPropagation()} // Stop dismiss on tap content
              style={[styles.bottomSheet, { paddingBottom: Platform.OS === 'ios' ? 34 : Spacing[5] }]}
            >
              <View style={styles.sheetHandle} />
              
              <View style={styles.header}>
                <Text style={styles.title}>{title}</Text>
                <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.6}>
                  <X size={20} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.scrollContent} bounces={false}>
                {children}
              </ScrollView>
            </Pressable>
          ) : (
            // Desktop Centered Dialog
            <Pressable 
              onPress={(e) => e.stopPropagation()} 
              style={styles.dialog}
            >
              <View style={styles.header}>
                <Text style={styles.title}>{title}</Text>
                <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.6}>
                  <X size={20} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <View style={styles.dialogContent}>
                {children}
              </View>
            </Pressable>
          )}
        </View>
      </Pressable>
    </RNModal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Colors.bgOverlay,
  },
  container: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  // Mobile Sheet
  bottomSheet: {
    backgroundColor: Colors.bgBase,
    borderTopLeftRadius: Radius.xxl,
    borderTopRightRadius: Radius.xxl,
    width: '100%',
    maxHeight: '85%',
    paddingHorizontal: Spacing[5],
    paddingTop: Spacing[3],
    ...Shadows.modal,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.borderStrong,
    alignSelf: 'center',
    marginBottom: Spacing[4],
  },
  // Desktop Dialog
  dialog: {
    backgroundColor: Colors.bgBase,
    borderRadius: Radius.lg,
    width: 460,
    maxHeight: '90%',
    padding: Spacing[6],
    marginVertical: 'auto', // Centers vertically on web
    alignSelf: 'center',
    ...Shadows.modal,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dialogContent: {
    marginTop: Spacing[4],
  },
  // Shared
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: Spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  title: {
    fontSize: Typography.h3.fontSize,
    lineHeight: Typography.h3.lineHeight,
    fontFamily: Typography.h3.fontFamily,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  closeBtn: {
    padding: 4,
  },
  scrollContent: {
    marginTop: Spacing[4],
    flexGrow: 0,
  },
});
