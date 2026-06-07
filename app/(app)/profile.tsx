// app/(app)/profile.tsx
import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, ScrollView, TouchableOpacity, Platform, Image, ActivityIndicator, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Lock, ChevronRight, AlertTriangle, ShieldCheck, Heart, User, FileText } from 'lucide-react-native';

import { useAuthStore } from '../../stores/authStore';
import { useUIStore } from '../../stores/uiStore';
import { Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { Spacing, Radius } from '../../constants/spacing';
import { Shadows } from '../../constants/shadows';
import { Endpoints } from '../../constants/endpoints';
import { apiRequest } from '../../lib/api';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Divider } from '../../components/ui/Divider';
import { Card } from '../../components/ui/Card';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, updateUser, logout } = useAuthStore();
  const { showToast } = useUIStore();

  const [loading, setLoading] = useState(false);
  const [profileEmail, setProfileEmail] = useState('');

  // Editable Fields
  const [name, setName] = useState(user?.name || '');
  const [bloodGroup, setBloodGroup] = useState(user?.blood_group || 'Unknown');
  const [medicalNotes, setMedicalNotes] = useState(user?.medical_notes || '');
  const [hasChanges, setHasChanges] = useState(false);
  const [savingDetails, setSavingDetails] = useState(false);
  const [showBloodPicker, setShowBloodPicker] = useState(false);

  // Password Modal States
  const [passwordModalVisible, setPasswordModalVisible] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passError, setPassError] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  // Image upload state
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoPickerVisible, setPhotoPickerVisible] = useState(false);

  // Delete Modal States
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  // Fetch email and update internal states
  useEffect(() => {
    const fetchProfileData = async () => {
      setLoading(true);
      try {
        const res = await apiRequest(Endpoints.profile.base);
        setProfileEmail(res.data.email);
        setName(res.data.name);
        setBloodGroup(res.data.blood_group);
        setMedicalNotes(res.data.medical_notes);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchProfileData();
  }, []);

  // Track if details form has modified fields
  useEffect(() => {
    const isNameChanged = name.trim() !== (user?.name || '').trim();
    const isBloodChanged = bloodGroup !== (user?.blood_group || 'Unknown');
    const isNotesChanged = medicalNotes.trim() !== (user?.medical_notes || '').trim();
    
    setHasChanges(isNameChanged || isBloodChanged || isNotesChanged);
  }, [name, bloodGroup, medicalNotes, user]);

  const handleSaveChanges = async () => {
    if (!name.trim()) {
      showToast('Name is required', 'danger');
      return;
    }

    setSavingDetails(true);
    try {
      const res = await apiRequest(Endpoints.profile.base, {
        method: 'PUT',
        body: {
          name: name.trim(),
          blood_group: bloodGroup,
          medical_notes: medicalNotes.trim(),
        },
      });

      updateUser({
        name: res.data.name,
        blood_group: res.data.blood_group,
        medical_notes: res.data.medical_notes,
      });

      showToast('Profile updated successfully!', 'success');
      setHasChanges(false);
    } catch (e) {
      // API toast
    } finally {
      setSavingDetails(false);
    }
  };

  // Image picking methods
  const pickImage = async (useCamera = false) => {
    setPhotoPickerVisible(false);
    try {
      let result;
      if (useCamera) {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          showToast('Camera permission is required.', 'warning');
          return;
        }
        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.8,
        });
      } else {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          showToast('Gallery permission is required.', 'warning');
          return;
        }
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.8,
        });
      }

      if (!result.canceled && result.assets && result.assets[0].uri) {
        uploadPhoto(result.assets[0].uri);
      }
    } catch (error) {
      showToast('Failed to select image', 'danger');
    }
  };

  const uploadPhoto = async (uri: string) => {
    setUploadingPhoto(true);
    showToast('Uploading profile photo...', 'info');

    // Build FormData
    const formData = new FormData();
    // In React Native, the file object structure is specific:
    const uriParts = uri.split('/');
    const fileName = uriParts[uriParts.length - 1];
    
    formData.append('file', {
      uri: Platform.OS === 'ios' ? uri.replace('file://', '') : uri,
      name: fileName || 'photo.jpg',
      type: 'image/jpeg',
    } as any);

    try {
      const response = await apiRequest(Endpoints.profile.photo, {
        method: 'POST',
        body: formData,
        headers: {
          // fetch will calculate content-type boundary for multipart automatically
        }
      });
      
      const newUrl = response.data.photo_url;
      updateUser({ profile_photo: newUrl });
      showToast('Photo uploaded successfully!', 'success');
    } catch (err) {
      // Handled
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleChangePassword = async () => {
    setPassError(null);
    if (!newPassword) {
      setPassError('Password cannot be empty');
      return;
    }
    if (newPassword.length < 6) {
      setPassError('Password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPassError('Passwords do not match');
      return;
    }

    setSavingPassword(true);
    try {
      await apiRequest(Endpoints.auth.changePassword, {
        method: 'POST',
        body: { new_password: newPassword },
      });
      showToast('Password changed successfully!', 'success');
      setPasswordModalVisible(false);
      setNewPassword('');
      setConfirmPassword('');
    } catch (e) {
      // API error toast
    } finally {
      setSavingPassword(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== 'DELETE') {
      showToast("Please type 'DELETE' to confirm.", 'warning');
      return;
    }

    setDeletingAccount(true);
    try {
      await apiRequest(Endpoints.profile.account, {
        method: 'DELETE',
        body: { confirmation: 'DELETE' },
      });
      
      showToast('Your account was deleted successfully.', 'success');
      setDeleteModalVisible(false);
      
      // Clean tokens and logout
      await logout();
      router.replace('/(auth)/login');
    } catch (e) {
      // Handled
    } finally {
      setDeletingAccount(false);
    }
  };

  const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-', 'Unknown'];

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="small" color={Colors.primary} />
      </View>
    );
  }

  const getInitials = (n: string) => {
    const parts = n.split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return n.slice(0, 2).toUpperCase();
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled" bounces={true}>
      <Text style={styles.title}>My Profile</Text>

      {/* Profile Photo Centered Card */}
      <View style={styles.photoCard}>
        <View style={styles.avatarWrapper}>
          <TouchableOpacity 
            onPress={() => setPhotoPickerVisible(true)} 
            disabled={uploadingPhoto} 
            activeOpacity={0.8}
            style={styles.avatarTouch}
          >
            {user?.profile_photo ? (
              <Image source={{ uri: user.profile_photo }} style={styles.profileImg} />
            ) : (
              <View style={styles.profilePlaceholder}>
                <Text style={styles.placeholderText}>{getInitials(user?.name || '')}</Text>
              </View>
            )}
            
            {uploadingPhoto ? (
              <View style={styles.uploadingOverlay}>
                <ActivityIndicator size="small" color="#FFFFFF" />
              </View>
            ) : (
              <View style={styles.cameraOverlay}>
                <Camera size={16} color="#FFFFFF" />
              </View>
            )}
          </TouchableOpacity>
        </View>

        <Text style={styles.profileName}>{user?.name}</Text>
        <Text style={styles.profileRelation}>SafePulse Owner</Text>
      </View>

      {/* Personal Details Section */}
      <Card style={styles.card}>
        <View style={styles.sectionTitleRow}>
          <User size={16} color={Colors.primary} style={{ marginRight: 8 }} />
          <Text style={styles.sectionLabel}>Personal Details</Text>
        </View>

        <Input
          label="Full Name"
          placeholder="John Doe"
          value={name}
          onChangeText={setName}
        />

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

        <View style={{ marginTop: Spacing[4] }}>
          <View style={styles.notesHeader}>
            <Text style={styles.customLabel}>Medical Notes</Text>
            <Text style={styles.counterText}>{medicalNotes.length}/500</Text>
          </View>
          <View style={styles.textareaWrapper}>
            <TextInput
              style={styles.textarea}
              placeholder="Allergies, chronic illness, blood details..."
              placeholderTextColor={Colors.textTertiary}
              multiline={true}
              maxLength={500}
              value={medicalNotes}
              onChangeText={setMedicalNotes}
              // web custom layout support
              {...Platform.select({
                web: {
                  style: { outlineWidth: 0, minHeight: 80, borderStyle: 'none' }
                }
              })}
            />
          </View>
        </View>

        <Button
          label="Save Changes"
          onPress={handleSaveChanges}
          disabled={!hasChanges}
          loading={savingDetails}
          style={{ marginTop: Spacing[6] }}
        />
      </Card>

      {/* Account Settings Section */}
      <Card style={[styles.card, { marginTop: 20 }]}>
        <View style={styles.sectionTitleRow}>
          <ShieldCheck size={16} color={Colors.primary} style={{ marginRight: 8 }} />
          <Text style={styles.sectionLabel}>Account Settings</Text>
        </View>

        {/* Email read only */}
        <View style={styles.rowItem}>
          <View style={styles.rowInfo}>
            <Text style={styles.rowTitle}>Email Address</Text>
            <Text style={styles.rowValue}>{profileEmail}</Text>
          </View>
          <Lock size={18} color={Colors.textTertiary} />
        </View>

        <Divider style={{ marginVertical: 12 }} />

        {/* Change password click row */}
        <TouchableOpacity 
          onPress={() => setPasswordModalVisible(true)} 
          style={styles.rowItem}
          activeOpacity={0.6}
        >
          <View style={styles.rowInfo}>
            <Text style={styles.rowTitle}>Change Password</Text>
            <Text style={styles.rowValue}>Update login password</Text>
          </View>
          <ChevronRight size={18} color={Colors.textSecondary} />
        </TouchableOpacity>
      </Card>

      {/* Danger Zone Section */}
      <Card style={[styles.card, { marginTop: 20, borderColor: Colors.dangerLight }]}>
        <View style={styles.sectionTitleRow}>
          <AlertTriangle size={16} color={Colors.danger} style={{ marginRight: 8 }} />
          <Text style={[styles.sectionLabel, { color: Colors.danger }]}>Danger Zone</Text>
        </View>
        <Text style={styles.dangerWarning}>
          Permanently delete all registered emergency contacts, historical alert logs, settings, and auth user details. This operation is non-reversible.
        </Text>
        <Button
          label="Delete My Account"
          variant="ghost"
          textStyle={{ color: Colors.danger }}
          onPress={() => setDeleteModalVisible(true)}
          style={[styles.deleteBtn, { borderColor: Colors.danger }]}
        />
      </Card>

      {/* Photo Picker Modal */}
      <Modal
        visible={photoPickerVisible}
        onClose={() => setPhotoPickerVisible(false)}
        title="Upload profile photo"
      >
        <View style={styles.pickerModalContent}>
          <TouchableOpacity onPress={() => pickImage(true)} style={styles.pickerModalBtn} activeOpacity={0.7}>
            <Camera size={24} color={Colors.primary} />
            <Text style={styles.pickerModalBtnText}>Take Photo</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => pickImage(false)} style={styles.pickerModalBtn} activeOpacity={0.7}>
            <FileText size={24} color={Colors.primary} />
            <Text style={styles.pickerModalBtnText}>Choose from Gallery</Text>
          </TouchableOpacity>
        </View>
      </Modal>

      {/* Change Password Modal */}
      <Modal
        visible={passwordModalVisible}
        onClose={() => setPasswordModalVisible(false)}
        title="Update Password"
      >
        <View>
          <Input
            label="New Password"
            placeholder="••••••••"
            secureTextEntry={true}
            value={newPassword}
            onChangeText={(t) => { setNewPassword(t); setPassError(null); }}
            autoCapitalize="none"
          />
          <Input
            label="Confirm New Password"
            placeholder="••••••••"
            secureTextEntry={true}
            value={confirmPassword}
            onChangeText={(t) => { setConfirmPassword(t); setPassError(null); }}
            autoCapitalize="none"
            error={passError}
          />
          <Button
            label="Update Password"
            onPress={handleChangePassword}
            loading={savingPassword}
            style={{ marginTop: 16 }}
          />
        </View>
      </Modal>

      {/* Delete Account Modal */}
      <Modal
        visible={deleteModalVisible}
        onClose={() => setDeleteModalVisible(false)}
        title="Delete Account permanently"
      >
        <View style={{ alignItems: 'center' }}>
          <AlertTriangle size={40} color={Colors.danger} style={{ marginBottom: 12 }} />
          <Text style={styles.deleteModalBody}>
            Warning: This will delete everything in your SafePulse account. To proceed, please type <Text style={{ fontWeight: 'bold', color: Colors.textPrimary }}>DELETE</Text> in the box below.
          </Text>
          
          <Input
            label="Confirmation"
            placeholder="DELETE"
            value={deleteConfirmText}
            onChangeText={setDeleteConfirmText}
            autoCapitalize="characters"
          />

          <View style={{ width: '100%', gap: 12, marginTop: 12 }}>
            <Button
              label="Delete Account"
              variant="danger"
              onPress={handleDeleteAccount}
              loading={deletingAccount}
              disabled={deleteConfirmText !== 'DELETE'}
            />
            <TouchableOpacity 
              onPress={() => setDeleteModalVisible(false)}
              disabled={deletingAccount}
              style={styles.cancelDeleteTouch}
            >
              <Text style={styles.cancelDeleteText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing[6],
    backgroundColor: Colors.bgSubtle,
  },
  title: {
    fontSize: Typography.h2.fontSize,
    lineHeight: Typography.h2.lineHeight,
    fontFamily: Typography.h2.fontFamily,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 24,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.bgSubtle,
  },
  
  // Profile Photo Card
  photoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    padding: Spacing[6],
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 20,
    ...Shadows.card,
  },
  avatarWrapper: {
    position: 'relative',
    marginBottom: 16,
  },
  avatarTouch: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  profileImg: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  profilePlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: 32,
    fontWeight: '700',
    color: Colors.primary,
    fontFamily: Typography.bodyBold.fontFamily,
  },
  cameraOverlay: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  uploadingOverlay: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileName: {
    fontSize: Typography.h2.fontSize,
    lineHeight: Typography.h2.lineHeight,
    fontFamily: Typography.h2.fontFamily,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  profileRelation: {
    fontSize: Typography.small.fontSize,
    color: Colors.textTertiary,
    fontFamily: Typography.small.fontFamily,
    marginTop: 4,
  },

  // Cards
  card: {
    backgroundColor: '#FFFFFF',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  sectionLabel: {
    fontSize: Typography.label.fontSize,
    lineHeight: Typography.label.lineHeight,
    fontFamily: Typography.label.fontFamily,
    fontWeight: '700',
    color: Colors.textPrimary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  // Picker
  customLabel: {
    fontSize: Typography.label.fontSize,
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
    maxHeight: 180,
    overflow: 'scroll',
    zIndex: 100,
  },
  dropdownItem: {
    height: 40,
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
    textAlignVertical: 'top',
    padding: 0,
  },

  // Account
  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  rowInfo: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  rowValue: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 4,
  },

  // Danger
  dangerWarning: {
    fontSize: Typography.small.fontSize,
    color: Colors.textSecondary,
    lineHeight: 18,
    marginBottom: 16,
  },
  deleteBtn: {
    borderWidth: 1,
    height: 48,
  },

  // Photo pickers
  pickerModalContent: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
  },
  pickerModalBtn: {
    alignItems: 'center',
    gap: 8,
  },
  pickerModalBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textPrimary,
  },

  // Delete modal body
  deleteModalBody: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 20,
  },
  cancelDeleteTouch: {
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelDeleteText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
});
