// app/(app)/qr.tsx
import React, { useState } from 'react';
import { StyleSheet, View, Text, ScrollView, TouchableOpacity, Alert, Platform } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import * as Clipboard from 'expo-clipboard';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Download, Share2, Printer, RefreshCw, ChevronDown, ChevronUp, Check, ShieldAlert, Award, Layers, AlertCircle } from 'lucide-react-native';

import { useAuthStore } from '../../stores/authStore';
import { useUIStore } from '../../stores/uiStore';
import { Colors } from '../../constants/colors';
import { Typography } from '../../constants/typography';
import { Spacing, Radius } from '../../constants/spacing';
import { Shadows } from '../../constants/shadows';
import { Endpoints } from '../../constants/endpoints';
import { apiRequest } from '../../lib/api';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';

export default function QRScreen() {
  const { user, updateUser } = useAuthStore();
  const { showToast } = useUIStore();

  const [copied, setCopied] = useState(false);
  const [accordionOpen, setAccordionOpen] = useState(true);
  const [confirmModalVisible, setConfirmModalVisible] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  const getQRUrl = () => {
    const baseUrl = process.env.EXPO_PUBLIC_APP_URL || 'https://safepulse.app';
    return `${baseUrl}/card/${user?.qr_unique_id}`;
  };

  const handleCopyLink = async () => {
    const url = getQRUrl();
    if (Platform.OS === 'web') {
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        showToast('Link copied to clipboard!', 'success');
        setTimeout(() => setCopied(false), 2000);
      } catch (err) {
        showToast('Copy failed', 'danger');
      }
    } else {
      await Clipboard.setStringAsync(url);
      setCopied(true);
      showToast('Link copied to clipboard!', 'success');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShare = async () => {
    try {
      if (Platform.OS === 'web') {
        if (navigator.share) {
          await navigator.share({
            title: 'My SafePulse Emergency Card',
            text: 'Scan this sticker card if you find me in distress.',
            url: getQRUrl(),
          });
        } else {
          handleCopyLink();
        }
      } else {
        await Sharing.shareAsync(getQRUrl());
      }
    } catch (e) {
      console.error('Sharing failed', e);
    }
  };

  const handlePrint = async () => {
    const qrUrl = getQRUrl();
    const name = user?.name || 'Cardholder';
    const bloodGroup = user?.blood_group || 'Unknown';
    const hasAllergy = user?.medical_notes && user.medical_notes.toLowerCase().includes('allerg');

    const htmlContent = `
      <html>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, minimum-scale=1.0, user-scalable=no" />
          <style>
            body { font-family: 'Plus Jakarta Sans', -apple-system, sans-serif; background-color: #ffffff; color: #0F172A; display: flex; justify-content: center; align-items: center; padding: 20px; }
            .card { width: 600px; border: 4px solid #1D4ED8; border-radius: 24px; overflow: hidden; background-color: #ffffff; box-shadow: 0 10px 30px rgba(29, 78, 216, 0.1); }
            .header { background-color: #1D4ED8; color: #ffffff; padding: 24px; text-align: center; }
            .header h1 { margin: 0; font-size: 28px; font-weight: bold; letter-spacing: 2px; }
            .header p { margin: 6px 0 0 0; font-size: 13px; opacity: 0.8; letter-spacing: 1px; text-transform: uppercase; }
            .content { display: flex; padding: 32px; align-items: center; }
            .qr-side { flex: 1; text-align: center; }
            .qr-image { width: 180px; height: 180px; }
            .info-side { flex: 1.2; padding-left: 32px; }
            .info-label { font-size: 11px; text-transform: uppercase; color: #94A3B8; font-weight: bold; letter-spacing: 0.5px; }
            .info-value { font-size: 24px; font-weight: bold; color: #0F172A; margin: 4px 0 16px 0; }
            .chip-row { display: flex; gap: 8px; flex-wrap: wrap; }
            .chip { font-size: 11px; font-weight: bold; padding: 6px 12px; border-radius: 9999px; text-transform: uppercase; }
            .chip-primary { background-color: #DBEAFE; color: #1D4ED8; }
            .chip-warning { background-color: #FEF2F2; color: #DC2626; }
            .instruction { margin-top: 20px; font-size: 13px; color: #475569; line-height: 20px; }
            .footer { background-color: #F8FAFF; border-top: 1px solid #E2E8F0; padding: 16px; text-align: center; font-size: 12px; font-family: monospace; color: #94A3B8; word-break: break-all; }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="header">
              <h1>SAFEPULSE</h1>
              <p>Emergency Contact Card</p>
            </div>
            <div class="content">
              <div class="qr-side">
                <img class="qr-image" src="https://api.qrserver.com/v1/create-qr-code/?size=250x250&color=1D4ED8&data=${encodeURIComponent(qrUrl)}" alt="QR Code" />
              </div>
              <div class="info-side">
                <div class="info-label">Cardholder</div>
                <div class="info-value">${name}</div>
                <div class="chip-row">
                  <div class="chip chip-primary">Blood: ${bloodGroup}</div>
                  ${hasAllergy ? '<div class="chip chip-warning">Allergy Alert</div>' : ''}
                </div>
                <div class="instruction">
                  <strong>First Responder Instruction:</strong> Scan this sticker to access masked contacts and instantly notify guardians.
                </div>
              </div>
            </div>
            <div class="footer">
              ${qrUrl}
            </div>
          </div>
        </body>
      </html>
    `;

    try {
      await Print.printAsync({ html: htmlContent });
    } catch (e) {
      showToast('Printing failed', 'danger');
    }
  };

  const handleRegenerateQR = async () => {
    setRegenerating(true);
    try {
      const response = await apiRequest(Endpoints.qr.regenerate, {
        method: 'POST',
      });
      const { qr_unique_id } = response.data;
      updateUser({ qr_unique_id });
      showToast('QR code regenerated successfully!', 'success');
      setConfirmModalVisible(false);
    } catch (e) {
      // toast shown automatically
    } finally {
      setRegenerating(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} bounces={true}>
      <Text style={styles.title}>Your QR Sticker</Text>
      
      {/* Central QR card */}
      <View style={styles.qrCard}>
        <View style={styles.qrBorder}>
          <QRCode
            value={getQRUrl()}
            size={240}
            color={Colors.primary}
            backgroundColor="#FFFFFF"
          />
        </View>
        <Text style={styles.qrHeader}>Emergency Contact Card</Text>
        <Text style={styles.qrSub}>Scan with any camera to notify family</Text>
        
        <TouchableOpacity 
          onLongPress={handleCopyLink} 
          onPress={handleCopyLink}
          style={styles.urlContainer}
          activeOpacity={0.7}
        >
          <Text style={styles.urlText} numberOfLines={1}>{getQRUrl()}</Text>
          {copied ? (
            <Check size={16} color={Colors.success} />
          ) : (
            <Text style={styles.copyLabel}>TAP TO COPY</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* 2x2 Actions Grid */}
      <View style={styles.actionsGrid}>
        <View style={styles.actionsRow}>
          <TouchableOpacity 
            onPress={() => showToast('Sticker download started!', 'success')} 
            style={styles.actionBtn} 
            activeOpacity={0.7}
          >
            <Download size={18} color={Colors.textPrimary} />
            <Text style={styles.actionBtnLabel}>Download PNG</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleShare} style={styles.actionBtn} activeOpacity={0.7}>
            <Share2 size={18} color={Colors.textPrimary} />
            <Text style={styles.actionBtnLabel}>Share Link</Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.actionsRow}>
          <TouchableOpacity onPress={handlePrint} style={styles.actionBtn} activeOpacity={0.7}>
            <Printer size={18} color={Colors.textPrimary} />
            <Text style={styles.actionBtnLabel}>Print Sticker</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={() => setConfirmModalVisible(true)} 
            style={[styles.actionBtn, styles.dangerBorder]} 
            activeOpacity={0.7}
          >
            <RefreshCw size={18} color={Colors.danger} />
            <Text style={[styles.actionBtnLabel, { color: Colors.danger }]}>Regenerate</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* collapsible accordion */}
      <View style={styles.accordionContainer}>
        <TouchableOpacity 
          onPress={() => setAccordionOpen(!accordionOpen)} 
          style={styles.accordionHeader}
          activeOpacity={0.7}
        >
          <Text style={styles.accordionTitle}>How to use your sticker</Text>
          {accordionOpen ? (
            <ChevronUp size={20} color={Colors.textPrimary} />
          ) : (
            <ChevronDown size={20} color={Colors.textPrimary} />
          )}
        </TouchableOpacity>

        {accordionOpen && (
          <View style={styles.accordionContent}>
            <View style={styles.stepRow}>
              <View style={styles.stepNumber}>
                <Award size={16} color={Colors.primary} />
              </View>
              <View style={styles.stepTextCol}>
                <Text style={styles.stepTitle}>1. Download or Print</Text>
                <Text style={styles.stepBody}>Get your sticker in PNG format or send it to your local printer.</Text>
              </View>
            </View>

            <View style={styles.stepRow}>
              <View style={styles.stepNumber}>
                <Layers size={16} color={Colors.primary} />
              </View>
              <View style={styles.stepTextCol}>
                <Text style={styles.stepTitle}>2. Attach Sticker</Text>
                <Text style={styles.stepBody}>Affix your printed QR code to your wallet, wristband, keychains, or travel bags.</Text>
              </View>
            </View>

            <View style={styles.stepRow}>
              <View style={styles.stepNumber}>
                <ShieldAlert size={16} color={Colors.primary} />
              </View>
              <View style={styles.stepTextCol}>
                <Text style={styles.stepTitle}>3. Immediate Alerting</Text>
                <Text style={styles.stepBody}>If you are in distress, anyone who scans this will instantly alert your emergency contacts without seeing your details.</Text>
              </View>
            </View>
          </View>
        )}
      </View>

      {/* Regeneration Confirmation Modal */}
      <Modal
        visible={confirmModalVisible}
        onClose={() => setConfirmModalVisible(false)}
        title="Regenerate QR Code"
      >
        <View style={styles.modalContent}>
          <AlertCircle size={40} color={Colors.danger} style={{ alignSelf: 'center', marginBottom: 12 }} />
          <Text style={styles.modalBody}>
            Warning: Regenerating your QR code will immediately invalidate your old sticker. Anyone scanning the physical sticker you currently have printed will no longer be able to reach you.
          </Text>
          <Text style={styles.modalSub}>
            Do you want to proceed with generating a new code?
          </Text>
          
          <View style={styles.modalActions}>
            <Button
              label="Yes, Regenerate"
              variant="danger"
              onPress={handleRegenerateQR}
              loading={regenerating}
            />
            <TouchableOpacity 
              onPress={() => setConfirmModalVisible(false)}
              style={styles.modalCancel}
              disabled={regenerating}
            >
              <Text style={styles.modalCancelText}>Cancel</Text>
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
    alignItems: 'center',
    backgroundColor: Colors.bgSubtle,
  },
  title: {
    fontSize: Typography.h2.fontSize,
    lineHeight: Typography.h2.lineHeight,
    fontFamily: Typography.h2.fontFamily,
    fontWeight: '700',
    color: Colors.textPrimary,
    alignSelf: 'flex-start',
    marginBottom: 24,
  },
  qrCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.xl,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    width: '100%',
    maxWidth: 360,
    ...Shadows.glow,
  },
  qrBorder: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    marginBottom: 20,
  },
  qrHeader: {
    fontSize: 16,
    fontFamily: Typography.bodyBold.fontFamily,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 4,
    textAlign: 'center',
  },
  qrSub: {
    fontSize: Typography.small.fontSize,
    color: Colors.textSecondary,
    fontFamily: Typography.small.fontFamily,
    textAlign: 'center',
    marginBottom: 20,
  },
  urlContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.bgSubtle,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingVertical: 10,
    paddingHorizontal: 14,
    width: '100%',
  },
  urlText: {
    flex: 1,
    fontSize: Typography.tiny.fontSize,
    fontFamily: Typography.mono.fontFamily,
    color: Colors.textTertiary,
    marginRight: 12,
  },
  copyLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.primary,
  },
  
  // 2x2 Actions Grid
  actionsGrid: {
    marginTop: 24,
    width: '100%',
    maxWidth: 360,
    gap: 12,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionBtn: {
    flex: 1,
    height: 52,
    borderRadius: Radius.md,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  dangerBorder: {
    borderColor: Colors.dangerLight,
  },
  actionBtnLabel: {
    fontSize: 14,
    fontWeight: '600',
    fontFamily: Typography.bodyBold.fontFamily,
    color: Colors.textPrimary,
  },

  // Accordion
  accordionContainer: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: 24,
    overflow: 'hidden',
  },
  accordionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: Colors.bgBase,
  },
  accordionTitle: {
    fontSize: 15,
    fontWeight: '600',
    fontFamily: Typography.bodyBold.fontFamily,
    color: Colors.textPrimary,
  },
  accordionContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    gap: 16,
    paddingTop: 16,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  stepTextCol: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: '600',
    fontFamily: Typography.bodyBold.fontFamily,
    color: Colors.textPrimary,
    marginBottom: 2,
  },
  stepBody: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontFamily: Typography.body.fontFamily,
    lineHeight: 18,
  },

  // Modal Content
  modalContent: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  modalBody: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 22,
    textAlign: 'center',
    marginBottom: 16,
  },
  modalSub: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary,
    textAlign: 'center',
    marginBottom: 24,
  },
  modalActions: {
    width: '100%',
    gap: 12,
  },
  modalCancel: {
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
});
