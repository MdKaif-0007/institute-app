import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { Badge } from '../src/components/Badge';
import { FeedbackPanel } from '../src/components/FeedbackPanel';
import { LessonCard } from '../src/components/LessonCard';
import { PrimaryButton } from '../src/components/PrimaryButton';
import { ScreenContainer } from '../src/components/ScreenContainer';
import { SecondaryButton } from '../src/components/SecondaryButton';
import {
  useInvalidateInstituteQueries,
  useMarkFeePaidMutation,
} from '../src/hooks/useInstituteData';
import { ANALYTICS_EVENTS, logEvent } from '../src/services/analytics';
import { useAppStore } from '../src/store/useAppStore';
import { COLORS } from '../src/theme/tokens';
import {
  formatDisplayDate,
  formatINR,
  formatMonthLabel,
  getMonthKey,
  getStudentFeeStatus,
} from '../src/utils/formatters';
import { buildFeeReceiptHtml, generateAndSharePdf } from '../src/utils/pdfTemplates';
import { buildUpiUri, openUpiPayment } from '../src/utils/upi';
import {
  buildFeeReminderMessage,
  buildPaymentConfirmationMessage,
  sendWhatsAppMessage,
} from '../src/utils/whatsapp';

export default function ReceiptModalScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const students = useAppStore((s) => s.students);
  const batches = useAppStore((s) => s.batches);
  const feePayments = useAppStore((s) => s.feePayments);
  const profile = useAppStore((s) => s.profile);
  const unmarkFeePaid = useAppStore((s) => s.unmarkFeePaid);
  const invalidateAll = useInvalidateInstituteQueries();
  const markFeePaidMutation = useMarkFeePaidMutation();

  const [generatingPdf, setGeneratingPdf] = useState(false);

  const student = students.find((s) => s.id === params.studentId);
  const batch = batches.find((b) => b.id === student?.batchId);
  const monthKey = params.monthKey || getMonthKey();

  if (!student) {
    return (
      <ScreenContainer edges={['bottom', 'left', 'right']}>
        <View className="flex-1 items-center justify-center">
          <Text className="text-[16px] font-bold text-textPrimary">Student not found</Text>
        </View>
      </ScreenContainer>
    );
  }

  const feeInfo = getStudentFeeStatus({
    student,
    batch,
    feePayments,
    monthKey,
  });

  const amount =
    feeInfo.status === 'paid'
      ? Number(feeInfo.payment?.amountPaid || student.monthlyFee)
      : feeInfo.amountDue;

  const upiUri = buildUpiUri({
    upiId: profile.upiId,
    payeeName: profile.instituteName || profile.tutorName || 'Coaching Institute',
    amount,
    note: `${student.name} ${formatMonthLabel(monthKey)} Fee`,
  });

  const handleMarkPaid = async (method) => {
    await markFeePaidMutation.mutateAsync({
      studentId: student.id,
      batchId: student.batchId,
      monthKey,
      amountPaid: feeInfo.amountDue,
      method,
    });
  };

  const handleCopyUpi = async () => {
    if (!profile.upiId) return;
    await Clipboard.setStringAsync(profile.upiId);
    Alert.alert('Copied', `UPI ID (${profile.upiId}) copied to clipboard.`);
  };

  const handleLaunchUpiApp = async () => {
    const res = await openUpiPayment({
      upiId: profile.upiId,
      payeeName: profile.instituteName || 'Coaching Institute',
      amount,
      note: `${student.name} ${formatMonthLabel(monthKey)} Fee`,
    });
    if (!res.ok) {
      Alert.alert('UPI Payment Info', res.message);
    }
  };

  const handleSharePdfReceipt = async () => {
    if (!feeInfo.payment) return;
    setGeneratingPdf(true);
    try {
      const html = buildFeeReceiptHtml({
        instituteName: profile.instituteName || 'Coaching Institute',
        tutorName: profile.tutorName,
        studentName: student.name,
        parentPhone: student.parentPhone,
        batchName: batch?.name || 'Batch',
        monthKey,
        amountPaid: feeInfo.payment.amountPaid,
        paidDateISO: feeInfo.payment.paidDateISO,
        method: feeInfo.payment.method,
        receiptNo: feeInfo.payment.receiptNo,
        upiId: profile.upiId,
      });
      await generateAndSharePdf(html, `Receipt_${student.name}_${monthKey}`);
      logEvent(ANALYTICS_EVENTS.RECEIPT_SHARED, { studentId: student.id, type: 'pdf_receipt' });
    } catch (err) {
      Alert.alert('PDF Error', err?.message || 'Could not create PDF receipt.');
    } finally {
      setGeneratingPdf(false);
    }
  };

  const handleWhatsAppShare = async () => {
    const message =
      feeInfo.status === 'paid'
        ? buildPaymentConfirmationMessage({
            studentName: student.name,
            instituteName: profile.instituteName || 'Coaching Institute',
            amountPaid: feeInfo.payment.amountPaid,
            paidDateISO: feeInfo.payment.paidDateISO,
            monthKey,
            method: feeInfo.payment.method,
            receiptNo: feeInfo.payment.receiptNo,
          })
        : buildFeeReminderMessage({
            studentName: student.name,
            instituteName: profile.instituteName || 'Coaching Institute',
            amountDue: feeInfo.amountDue,
            dueDateISO: feeInfo.dueDateISO,
            monthKey,
            upiId: profile.upiId,
            tutorName: profile.tutorName,
          });

    const result = await sendWhatsAppMessage({
      phone: student.parentPhone,
      message,
    });
    if (result.ok) {
      logEvent(ANALYTICS_EVENTS.REMINDER_SENT, {
        studentId: student.id,
        status: feeInfo.status,
      });
      if (result.note) Alert.alert('Shared via Fallback', result.note);
    } else {
      Alert.alert('Share Failed', result.message);
    }
  };

  const handleUndoPayment = () => {
    if (!feeInfo.payment) return;
    Alert.alert('Undo Payment?', 'Mark this month back as unpaid?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Undo',
        style: 'destructive',
        onPress: () => {
          unmarkFeePaid(feeInfo.payment.id);
          invalidateAll();
        },
      },
    ]);
  };

  return (
    <ScreenContainer edges={['bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 40 }}>
        <LessonCard>
          <View className="flex-row items-start justify-between gap-2">
            <View className="flex-1">
              <Text className="text-[21px] font-extrabold text-textPrimary">
                {student.name}
              </Text>
              <Text className="text-[13px] font-medium text-textSecondary">
                {batch?.name || 'Batch'} • {formatMonthLabel(monthKey)}
              </Text>
            </View>
            <Badge label={feeInfo.status.toUpperCase()} variant={feeInfo.status} />
          </View>

          <View className="mt-3.5 items-center rounded-2xl border-2 border-border bg-surface p-4">
            <Text className="text-[13px] font-bold text-textSecondary">
              {feeInfo.status === 'paid' ? 'Amount Paid' : 'Fee Amount Due'}
            </Text>
            <Text className="my-1 text-[32px] font-extrabold text-textPrimary">
              {formatINR(amount)}
            </Text>
            {feeInfo.status === 'paid' ? (
              <Text className="text-center text-[12px] font-bold text-primaryPressed">
                Receipt {feeInfo.payment.receiptNo} • Paid on{' '}
                {formatDisplayDate(feeInfo.payment.paidDateISO)} (
                {String(feeInfo.payment.method).toUpperCase()})
              </Text>
            ) : (
              <Text className="text-center text-[12px] font-bold text-textSecondary">
                Due Date: {formatDisplayDate(feeInfo.dueDateISO)}
              </Text>
            )}
          </View>

          {feeInfo.status !== 'paid' ? (
            <View className="mt-4 gap-2.5">
              <Text className="text-[13px] font-extrabold text-textSecondary">
                Record payment received
              </Text>
              <View className="flex-row gap-2.5">
                <PrimaryButton
                  title="Paid via Cash"
                  variant="primary"
                  onPress={() => handleMarkPaid('cash')}
                  loading={markFeePaidMutation.isPending}
                  className="flex-1"
                />
                <PrimaryButton
                  title="Paid via UPI"
                  variant="secondary"
                  onPress={() => handleMarkPaid('upi')}
                  loading={markFeePaidMutation.isPending}
                  className="flex-1"
                />
              </View>
            </View>
          ) : (
            <View className="mt-4 gap-2.5">
              <FeedbackPanel
                variant="success"
                title="Payment recorded!"
                message="Download a PDF receipt or send confirmation directly on WhatsApp."
              />
              <PrimaryButton
                title="Download / share PDF receipt"
                onPress={handleSharePdfReceipt}
                loading={generatingPdf}
                icon={<Ionicons name="document-text-outline" size={18} color="#FFF" />}
              />
              <SecondaryButton
                title="Send confirmation on WhatsApp"
                variant="secondary"
                onPress={handleWhatsAppShare}
                icon={<Ionicons name="logo-whatsapp" size={18} color="#FFF" />}
              />
              <SecondaryButton
                title="Undo paid status"
                variant="subtle"
                compact
                onPress={handleUndoPayment}
              />
            </View>
          )}
        </LessonCard>

        {feeInfo.status !== 'paid' ? (
          <LessonCard>
            <Text className="text-[17px] font-extrabold text-textPrimary">
              Parent UPI payment & reminder
            </Text>
            {upiUri ? (
              <View className="mt-3 items-center gap-2">
                <View className="rounded-2xl border-2 border-border bg-white p-3.5">
                  <QRCode value={upiUri} size={172} />
                </View>
                <Text className="text-[14px] font-extrabold text-secondaryPressed">
                  UPI ID: {profile.upiId}
                </Text>
                <Text className="text-[13px] font-medium text-textSecondary">
                  Parents can scan with GPay, PhonePe, or Paytm
                </Text>

                <View className="mt-1 w-full flex-row gap-2.5">
                  <SecondaryButton
                    title="Copy UPI ID"
                    compact
                    onPress={handleCopyUpi}
                    className="flex-1"
                  />
                  <SecondaryButton
                    title="Test UPI app"
                    compact
                    onPress={handleLaunchUpiApp}
                    className="flex-1"
                  />
                </View>
              </View>
            ) : (
              <FeedbackPanel
                variant="info"
                title="Add your UPI ID"
                message="Set your UPI ID in Settings to display a live payment QR code and auto-include UPI links in WhatsApp reminders."
                className="mt-3"
              >
                <SecondaryButton
                  title="Add UPI ID in Settings"
                  compact
                  onPress={() => router.push('/settings')}
                />
              </FeedbackPanel>
            )}

            <PrimaryButton
              title="Send fee reminder on WhatsApp"
              variant="primary"
              onPress={handleWhatsAppShare}
              icon={<Ionicons name="logo-whatsapp" size={18} color="#FFF" />}
              className="mt-3.5"
            />
          </LessonCard>
        ) : null}
      </ScrollView>
    </ScreenContainer>
  );
}
