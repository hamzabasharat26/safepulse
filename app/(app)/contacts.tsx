// app/(app)/contacts.tsx
import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, ScrollView, TouchableOpacity, Platform, ActivityIndicator } from 'react-native';
import { Users, Plus, Edit2, Trash2, ArrowUp, ArrowDown, ShieldAlert, AlertCircle, Heart } from 'lucide-react-native';

import { useUIStore } from '../../stores/uiStore';
import { Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { Spacing, Radius } from '../../constants/spacing';
import { Shadows } from '../../constants/shadows';
import { Endpoints } from '../../constants/endpoints';
import { apiRequest } from '../../lib/api';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { MaskableField } from '../../components/ui/MaskableField';
import { EmptyState } from '../../components/ui/EmptyState';
import { Shimmer } from '../../components/ui/Shimmer';

interface Contact {
  id: string;
  name: string;
  relation: string;
  masked_email: string;
  masked_phone: string;
  order_index: number;
  real_email?: string;
  real_phone?: string;
}

export default function ContactsScreen() {
  const { showToast } = useUIStore();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);

  // Form Modal State
  const [formVisible, setFormVisible] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [formName, setFormName] = useState('');
  const [formRelation, setFormRelation] = useState('Guardian');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formErrorName, setFormErrorName] = useState<string | null>(null);
  const [formErrorEmail, setFormErrorEmail] = useState<string | null>(null);
  const [formErrorPhone, setFormErrorPhone] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Delete Modal State
  const [deleteVisible, setDeleteVisible] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deletingName, setDeletingName] = useState('');

  // Reveal States per contact
  const [revealStates, setRevealStates] = useState<Record<string, { email?: string; phone?: string; loadingEmail?: boolean; loadingPhone?: boolean }>>({});

  // Actions Loader/Success states inside MaskableFields
  const [actionStates, setActionStates] = useState<Record<string, { loadingEmail?: boolean; successEmail?: boolean; loadingPhone?: boolean; successPhone?: boolean }>>({});

  const fetchContacts = async () => {
    try {
      const response = await apiRequest(Endpoints.contacts.base);
      setContacts(response.data);
    } catch (e) {
      console.error('Failed to load contacts', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContacts();
  }, []);

  const openAddModal = () => {
    setEditingContact(null);
    setFormName('');
    setFormRelation('Guardian');
    setFormEmail('');
    setFormPhone('');
    setFormErrorName(null);
    setFormErrorEmail(null);
    setFormErrorPhone(null);
    setFormVisible(true);
  };

  const openEditModal = async (contact: Contact) => {
    setEditingContact(contact);
    setFormName(contact.name);
    setFormRelation(contact.relation);
    
    // Retrieve decrypted fields if previously revealed, or reveal immediately for edit fields
    setFormLoading(true);
    setFormVisible(true);
    
    try {
      const revealRes = await apiRequest(Endpoints.contacts.reveal(contact.id));
      setFormEmail(revealRes.data.email);
      setFormPhone(revealRes.data.phone);
    } catch (e) {
      setFormVisible(false);
    } finally {
      setFormLoading(false);
    }
  };

  const [formLoading, setFormLoading] = useState(false);

  const handleSaveContact = async () => {
    setFormErrorName(null);
    setFormErrorEmail(null);
    setFormErrorPhone(null);

    let hasError = false;
    if (!formName.trim()) {
      setFormErrorName('Name is required');
      hasError = true;
    }
    if (!formEmail.trim() || !formEmail.includes('@')) {
      setFormErrorEmail('Please enter a valid email address');
      hasError = true;
    }
    if (!formPhone.trim()) {
      setFormErrorPhone('Phone number is required');
      hasError = true;
    }

    if (hasError) return;

    setSubmitting(true);
    try {
      const payload = {
        name: formName.trim(),
        relation: formRelation,
        email: formEmail.trim(),
        phone: formPhone.trim(),
      };

      if (editingContact) {
        // Edit Operation
        await apiRequest(Endpoints.contacts.detail(editingContact.id), {
          method: 'PUT',
          body: payload,
        });
        showToast('Contact updated successfully', 'success');
      } else {
        // Add Operation
        await apiRequest(Endpoints.contacts.base, {
          method: 'POST',
          body: payload,
        });
        showToast('Contact added successfully', 'success');
      }
      
      setFormVisible(false);
      fetchContacts();
    } catch (e) {
      // API error toast triggered globally
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = (contact: Contact) => {
    setDeletingId(contact.id);
    setDeletingName(contact.name);
    setDeleteVisible(true);
  };

  const handleDelete = async () => {
    if (!deletingId) return;
    try {
      await apiRequest(Endpoints.contacts.detail(deletingId), {
        method: 'DELETE',
      });
      showToast('Contact removed successfully', 'success');
      setDeleteVisible(false);
      fetchContacts();
    } catch (e) {
      // Handled
    }
  };

  const handleMove = async (index: number, direction: 'up' | 'down') => {
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    if (swapIndex < 0 || swapIndex >= contacts.length) return;

    const reordered = [...contacts];
    const temp = reordered[index];
    reordered[index] = reordered[swapIndex];
    reordered[swapIndex] = temp;

    setContacts(reordered); // Optimistic UI update

    try {
      await apiRequest(Endpoints.contacts.reorder, {
        method: 'PUT',
        body: { ordered_ids: reordered.map((c) => c.id) },
      });
      showToast('Priority order saved', 'success');
    } catch (e) {
      fetchContacts(); // Rollback if API fails
    }
  };

  // Triggers secure API decryption call
  const handleReveal = async (contactId: string, field: 'email' | 'phone') => {
    // If we already have the real value cached, do not trigger API call
    const cached = revealStates[contactId];
    if (cached && cached[field]) return;

    // Set loading indicator inside MaskableField
    setRevealStates((prev) => ({
      ...prev,
      [contactId]: {
        ...prev[contactId],
        [field === 'email' ? 'loadingEmail' : 'loadingPhone']: true
      }
    }));

    try {
      const response = await apiRequest(Endpoints.contacts.reveal(contactId));
      const { email, phone } = response.data;
      
      setRevealStates((prev) => ({
        ...prev,
        [contactId]: {
          email,
          phone,
          loadingEmail: false,
          loadingPhone: false
        }
      }));
    } catch (e) {
      setRevealStates((prev) => ({
        ...prev,
        [contactId]: {
          ...prev[contactId],
          loadingEmail: false,
          loadingPhone: false
        }
      }));
    }
  };

  const executeActionMock = (contactId: string, field: 'email' | 'phone') => {
    // Scaffold demo testing action
    setActionStates((prev) => ({
      ...prev,
      [contactId]: {
        ...prev[contactId],
        [field === 'email' ? 'loadingEmail' : 'loadingPhone']: true
      }
    }));

    setTimeout(() => {
      setActionStates((prev) => ({
        ...prev,
        [contactId]: {
          ...prev[contactId],
          [field === 'email' ? 'loadingEmail' : 'loadingPhone']: false,
          [field === 'email' ? 'successEmail' : 'successPhone']: true,
        }
      }));

      showToast(`Test alert sent to ${field === 'email' ? 'Email' : 'Phone'}!`, 'success');

      // Clear checkmark after 3 seconds
      setTimeout(() => {
        setActionStates((prev) => ({
          ...prev,
          [contactId]: {
            ...prev[contactId],
            [field === 'email' ? 'successEmail' : 'successPhone']: false,
          }
        }));
      }, 3000);
    }, 1200);
  };

  const RELATION_OPTIONS = ['Mother', 'Father', 'Guardian', 'Sibling', 'Doctor', 'Friend', 'Other'];

  const renderSkeletons = () => (
    <View style={{ gap: 12 }}>
      <Shimmer height={180} borderRadius={16} />
      <Shimmer height={180} borderRadius={16} />
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header Info */}
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>Emergency Contacts</Text>
          <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>{contacts.length}/5</Text>
          </View>
        </View>
        
        {contacts.length < 5 && !loading && (
          <TouchableOpacity onPress={openAddModal} style={styles.addBtn} activeOpacity={0.7}>
            <Plus size={18} color="#FFFFFF" strokeWidth={2.5} style={{ marginRight: 6 }} />
            <Text style={styles.addBtnText}>Add Contact</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Limit Alert Banner */}
      {contacts.length >= 5 && (
        <View style={styles.limitBanner}>
          <AlertCircle size={20} color={Colors.location} style={{ marginRight: 10 }} />
          <View style={{ flex: 1 }}>
            <Text style={styles.limitTitle}>Maximum of 5 contacts reached</Text>
            <Text style={styles.limitBody}>Remove an existing contact to add a new one.</Text>
          </View>
        </View>
      )}

      {/* Main List */}
      {loading ? (
        <ScrollView contentContainerStyle={styles.listContent}>{renderSkeletons()}</ScrollView>
      ) : contacts.length === 0 ? (
        <EmptyState
          Icon={Users}
          title="No contacts yet"
          description="Add your emergency contacts so a stranger can reach them if you need help."
          actionLabel="Add Contact"
          onAction={openAddModal}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.listContent} bounces={true}>
          {contacts.map((contact, index) => {
            const isFirst = index === 0;
            const isLast = index === contacts.length - 1;
            const reveal = revealStates[contact.id] || {};
            const act = actionStates[contact.id] || {};

            return (
              <Card key={contact.id} style={styles.contactCard}>
                {/* Drag / Priority Shift Headers */}
                <View style={styles.cardHeader}>
                  <Avatar name={contact.name} size={44} />
                  
                  <View style={styles.cardInfo}>
                    <Text style={styles.cardName}>{contact.name}</Text>
                    <View style={{ flexDirection: 'row', gap: 6, marginTop: 4, alignItems: 'center' }}>
                      <Badge label={contact.relation} />
                      {isFirst && (
                        <View style={styles.primaryBadge}>
                          <Heart size={10} color={Colors.locationDark} style={{ marginRight: 4 }} />
                          <Text style={styles.primaryBadgeText}>Primary</Text>
                        </View>
                      )}
                    </View>
                  </View>

                  {/* Reordering Chevron Up/Down */}
                  <View style={styles.reorderCol}>
                    <TouchableOpacity 
                      disabled={isFirst} 
                      onPress={() => handleMove(index, 'up')}
                      style={[styles.reorderBtn, isFirst && styles.reorderBtnDisabled]}
                    >
                      <ArrowUp size={16} color={isFirst ? Colors.textTertiary : Colors.textPrimary} />
                    </TouchableOpacity>
                    <TouchableOpacity 
                      disabled={isLast} 
                      onPress={() => handleMove(index, 'down')}
                      style={[styles.reorderBtn, isLast && styles.reorderBtnDisabled]}
                    >
                      <ArrowDown size={16} color={isLast ? Colors.textTertiary : Colors.textPrimary} />
                    </TouchableOpacity>
                  </View>
                  
                  {/* Actions Column */}
                  <View style={styles.actionsCol}>
                    <TouchableOpacity onPress={() => openEditModal(contact)} style={styles.actionIconBtn} activeOpacity={0.6}>
                      <Edit2 size={16} color={Colors.textSecondary} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => confirmDelete(contact)} style={styles.actionIconBtn} activeOpacity={0.6}>
                      <Trash2 size={16} color={Colors.danger} />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Maskable fields */}
                <View style={styles.fieldsBlock}>
                  <MaskableField
                    label="Email"
                    maskedValue={contact.masked_email}
                    realValue={reveal.email}
                    actionLabel="Test Email"
                    actionColor={Colors.message}
                    onAction={() => executeActionMock(contact.id, 'email')}
                    isLoading={reveal.loadingEmail || act.loadingEmail}
                    isSuccess={act.successEmail}
                    revealDuration={5000}
                    // Fetch real data upon first toggle press
                    onRevealPress={() => handleReveal(contact.id, 'email')}
                  />
                  <View style={{ height: 10 }} />
                  <MaskableField
                    label="Phone"
                    maskedValue={contact.masked_phone}
                    realValue={reveal.phone}
                    actionLabel="Test SMS"
                    actionColor={Colors.callback}
                    onAction={() => executeActionMock(contact.id, 'phone')}
                    isLoading={reveal.loadingPhone || act.loadingPhone}
                    isSuccess={act.successPhone}
                    revealDuration={5000}
                    onRevealPress={() => handleReveal(contact.id, 'phone')}
                  />
                </View>
              </Card>
            );
          })}
        </ScrollView>
      )}

      {/* Add / Edit Form Modal */}
      <Modal
        visible={formVisible}
        onClose={() => setFormVisible(false)}
        title={editingContact ? 'Edit Contact' : 'Add Contact'}
      >
        {formLoading ? (
          <View style={{ padding: 40, alignItems: 'center' }}>
            <ActivityIndicator size="small" color={Colors.primary} />
          </View>
        ) : (
          <View>
            <Input
              label="Contact Name"
              placeholder="e.g. Sarah Doe"
              value={formName}
              onChangeText={(t) => { setFormName(t); setFormErrorName(null); }}
              error={formErrorName}
            />

            <Text style={styles.modalLabel}>Relation</Text>
            <View style={styles.pickerRow}>
              {RELATION_OPTIONS.map((rel) => (
                <TouchableOpacity
                  key={rel}
                  onPress={() => setFormRelation(rel)}
                  style={[
                    styles.pickerChip,
                    formRelation === rel && styles.pickerChipActive
                  ]}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.pickerChipText, formRelation === rel && styles.pickerChipTextActive]}>
                    {rel}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Input
              label="Email Address"
              placeholder="sarah@example.com"
              value={formEmail}
              onChangeText={(t) => { setFormEmail(t); setFormErrorEmail(null); }}
              error={formErrorEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <Input
              label="Phone Number"
              placeholder="+92 300 1234567"
              value={formPhone}
              onChangeText={(t) => { setFormPhone(t); setFormErrorPhone(null); }}
              error={formErrorPhone}
              keyboardType="phone-pad"
            />

            <View style={styles.formActions}>
              <Button
                label="Save Contact"
                onPress={handleSaveContact}
                loading={submitting}
              />
            </View>
          </View>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        visible={deleteVisible}
        onClose={() => setDeleteVisible(false)}
        title="Remove Contact"
      >
        <View style={{ alignItems: 'center' }}>
          <AlertCircle size={40} color={Colors.danger} style={{ marginBottom: 12 }} />
          <Text style={styles.deleteBody}>
            Are you sure you want to remove <Text style={{ fontWeight: 'bold' }}>{deletingName}</Text> from your emergency contact list?
          </Text>
          <View style={{ width: '100%', gap: 12, marginTop: 16 }}>
            <Button label="Yes, Delete" variant="danger" onPress={handleDelete} />
            <TouchableOpacity onPress={() => setDeleteVisible(false)} style={styles.cancelDeleteBtn}>
              <Text style={styles.cancelDeleteText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bgSubtle,
  },
  header: {
    backgroundColor: Colors.bgBase,
    paddingHorizontal: Spacing[6],
    paddingTop: 18,
    paddingBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: Typography.h2.fontSize,
    lineHeight: Typography.h2.lineHeight,
    fontFamily: Typography.h2.fontFamily,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  countBadge: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  countBadgeText: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: 'bold',
  },
  addBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: Radius.md,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: Typography.smallBold.fontSize,
    fontWeight: '600',
  },
  
  // Limit Banner
  limitBanner: {
    backgroundColor: Colors.warningLight,
    borderLeftWidth: 4,
    borderLeftColor: Colors.warning,
    padding: 14,
    marginHorizontal: Spacing[4],
    marginTop: Spacing[4],
    borderRadius: Radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
  },
  limitTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.locationDark,
  },
  limitBody: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },

  listContent: {
    padding: Spacing[4],
    gap: 16,
    flexGrow: 1,
  },
  
  // Contact Cards
  contactCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: Spacing[4],
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardInfo: {
    flex: 1,
    marginLeft: 12,
  },
  cardName: {
    fontSize: 16,
    fontFamily: Typography.bodyBold.fontFamily,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  primaryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.warningLight,
    borderWidth: 1,
    borderColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 1,
    borderRadius: Radius.full,
  },
  primaryBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.locationDark,
    textTransform: 'uppercase',
  },
  
  // Reordering
  reorderCol: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: Colors.borderLight,
    borderRadius: Radius.sm,
    overflow: 'hidden',
    marginRight: 8,
  },
  reorderBtn: {
    padding: 6,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reorderBtnDisabled: {
    opacity: 0.3,
  },

  // Actions
  actionsCol: {
    flexDirection: 'row',
    gap: 8,
  },
  actionIconBtn: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    backgroundColor: Colors.bgSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },

  fieldsBlock: {
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingTop: 16,
  },

  // Modal styling
  modalLabel: {
    fontSize: Typography.label.fontSize,
    color: Colors.textSecondary,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  pickerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  pickerChip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: '#FFFFFF',
  },
  pickerChipActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  pickerChipText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  pickerChipTextActive: {
    color: Colors.primary,
    fontWeight: '600',
  },
  formActions: {
    marginTop: 24,
  },

  // Delete
  deleteBody: {
    fontSize: 15,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  cancelDeleteBtn: {
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelDeleteText: {
    fontSize: 15,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
});
