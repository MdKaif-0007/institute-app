import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, Text, View } from 'react-native';
import { Badge } from '../../src/components/Badge';
import { BatchSelector } from '../../src/components/BatchSelector';
import { LessonCard } from '../../src/components/LessonCard';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { ProgressBar } from '../../src/components/ProgressBar';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { SecondaryButton } from '../../src/components/SecondaryButton';
import {
  useMarkFeePaidMutation,
  useStudentsRosterQuery,
} from '../../src/hooks/useInstituteData';
import { ANALYTICS_EVENTS, logEvent } from '../../src/services/analytics';
import { useAppStore } from '../../src/store/useAppStore';
import { COLORS } from '../../src/theme/tokens';
import {
  formatDisplayDate,
  formatINR,
  formatMonthLabel,
  getMonthKey,
} from '../../src/utils/formatters';
import {
  buildMonthlyFeeStatementHtml,
  generateAndSharePdf,
} from '../../src/utils/pdfTemplates';
import { buildFeeReminderMessage, sendWhatsAppMessage } from '../../src/utils/whatsapp';

const STATUS_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'due', label: 'Due' },
  { key: 'paid', label: 'Paid' },
];

export default function FeesScreen() {
  const router = useRouter();
  const batches = useAppStore((s) => s.batches);
  const profile = useAppStore((s) => s.profile);
  const markFeePaidMutation = useMarkFeePaidMutation();

  const [selectedBatchId, setSelectedBatchId] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [exporting, setExporting] = useState(false);

  const monthKey = getMonthKey();
  const { data: roster = [] } = useStudentsRosterQuery({
    batchId: selectedBatchId,
    monthKey,
  });

  const totals = useMemo(() => {
    let collected = 0;
    let pending = 0;
    let overdue = 0;
    roster.forEach((s) => {
      if (s.feeStatus === 'paid') {
        collected += Number(s.payment?.amountPaid || 0);
      } else {
        pending += Number(s.amountDue || 0);
        if (s.feeStatus === 'overdue') overdue += 1;
      }
    });
    return { collected, pending, overdue };
  }, [roster]);

  const totalExpected = totals.collected + totals.pending;
  const collectionProgress = totalExpected > 0 ? totals.collected / totalExpected : 0;

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return roster;
    return roster.filter((s) => s.feeStatus === statusFilter);
  }, [roster, statusFilter]);

  const handleQuickMarkCash = async (student) => {
    await markFeePaidMutation.mutateAsync({
      studentId: student.id,
      batchId: student.batchId,
      monthKey,
      amountPaid: student.amountDue,
      method: 'cash',
    });
  };

  const handleSendReminder = async (student) => {
    const message = buildFeeReminderMessage({
      studentName: student.name,
      instituteName: profile.instituteName || 'Coaching Institute',
      amountDue: student.amountDue,
      dueDateISO: student.dueDateISO,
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
        channel: result.channel,
      });
      if (result.note) Alert.alert('Shared via Fallback', result.note);
    } else {
      Alert.alert('Unable to Send', result.message);
    }
  };

  const handleExportMonthlyStatement = async () => {
    setExporting(true);
    try {
      const html = buildMonthlyFeeStatementHtml({
        instituteName: profile.instituteName || 'Coaching Institute',
        monthKey,
        rows: roster.map((s) => ({
          studentName: s.name,
          batchName: s.batchName,
          amount: s.feeStatus === 'paid' ? s.payment?.amountPaid : s.amountDue,
          status: s.feeStatus,
        })),
      });
      await generateAndSharePdf(html, `Fee Statement ${formatMonthLabel(monthKey)}`);
      logEvent(ANALYTICS_EVENTS.RECEIPT_SHARED, { type: 'monthly_statement' });
    } catch (err) {
      Alert.alert('PDF Export Failed', err?.message || 'Unable to generate PDF');
    } finally {
      setExporting(false);
    }
  };

  return (
    <ScreenContainer>
      <View className="border-b-2 border-border bg-white px-5 pb-3 pt-3">
        <View className="mb-3 flex-row items-center justify-between">
          <View>
            <Text className="text-[26px] font-extrabold text-textPrimary">Fee Ledger</Text>
            <Text className="text-[13px] font-semibold text-textSecondary">
              {formatMonthLabel(monthKey)}
            </Text>
          </View>
          <Pressable
            onPress={handleExportMonthlyStatement}
            disabled={exporting || roster.length === 0}
            accessibilityRole="button"
            className="min-h-[40px] flex-row items-center gap-1.5 rounded-full border-2 border-secondary/30 bg-secondaryTint px-3.5 py-1.5"
          >
            <Ionicons name="document-outline" size={16} color={COLORS.secondaryPressed} />
            <Text className="text-[12px] font-extrabold text-secondaryPressed">
              {exporting ? 'Exporting...' : 'Statement PDF'}
            </Text>
          </Pressable>
        </View>

        <View className="mb-2.5 flex-row gap-2">
          <View className="flex-1 rounded-2xl border-2 border-primary/30 bg-primaryTint p-2.5">
            <Text className="text-[11px] font-extrabold text-primaryPressed">COLLECTED</Text>
            <Text className="mt-0.5 text-[16px] font-extrabold text-primaryPressed">
              {formatINR(totals.collected)}
            </Text>
          </View>
          <View className="flex-1 rounded-2xl border-2 border-warning/30 bg-warningTint p-2.5">
            <Text className="text-[11px] font-extrabold text-warningPressed">PENDING</Text>
            <Text className="mt-0.5 text-[16px] font-extrabold text-warningPressed">
              {formatINR(totals.pending)}
            </Text>
          </View>
          <View className="flex-1 rounded-2xl border-2 border-danger/30 bg-dangerTint p-2.5">
            <Text className="text-[11px] font-extrabold text-dangerPressed">OVERDUE</Text>
            <Text className="mt-0.5 text-[16px] font-extrabold text-dangerPressed">
              {totals.overdue}
            </Text>
          </View>
        </View>

        <ProgressBar
          progress={collectionProgress}
          color="primary"
          heightClass="h-2.5"
          className="mb-2"
        />

        <BatchSelector
          batches={batches}
          selectedBatchId={selectedBatchId}
          onSelect={setSelectedBatchId}
        />

        <View className="mt-1.5 flex-row gap-2">
          {STATUS_FILTERS.map((f) => {
            const active = statusFilter === f.key;
            return (
              <Pressable
                key={f.key}
                onPress={() => setStatusFilter(f.key)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                className={`rounded-full border-2 px-3.5 py-1.5 ${
                  active
                    ? 'border-textPrimary bg-textPrimary'
                    : 'border-border bg-surface'
                }`}
              >
                <Text
                  className={`text-[12px] font-extrabold ${
                    active ? 'text-white' : 'text-textSecondary'
                  }`}
                >
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 32 }}
        ListEmptyComponent={
          <LessonCard tone="soft" className="items-center py-10">
            <Text className="text-[16px] font-extrabold text-textPrimary">
              No records in this view
            </Text>
            <Text className="mt-1 text-[13px] font-medium text-textSecondary">
              Switch filters or enroll students first.
            </Text>
          </LessonCard>
        }
        renderItem={({ item }) => (
          <LessonCard className="gap-3">
            <View className="flex-row items-start gap-2">
              <View className="flex-1">
                <Text className="text-[17px] font-extrabold text-textPrimary">
                  {item.name}
                </Text>
                <Text className="text-[13px] font-medium text-textSecondary">
                  {item.batchName}
                </Text>
                {item.feeStatus === 'paid' ? (
                  <Text className="mt-1 text-[12px] font-bold text-primaryPressed">
                    Paid {formatINR(item.payment?.amountPaid)} (
                    {String(item.payment?.method || 'cash').toUpperCase()}) on{' '}
                    {formatDisplayDate(item.payment?.paidDateISO)}
                  </Text>
                ) : (
                  <Text className="mt-1 text-[12px] font-bold text-textPrimary">
                    Due: {formatINR(item.amountDue)} • Due{' '}
                    {formatDisplayDate(item.dueDateISO)}
                  </Text>
                )}
              </View>
              <Badge label={item.feeStatus.toUpperCase()} variant={item.feeStatus} />
            </View>

            {item.feeStatus === 'paid' ? (
              <SecondaryButton
                title="Receipt / PDF / Share"
                compact
                onPress={() => router.push(`/receipt-modal?studentId=${item.id}`)}
                icon={<Ionicons name="receipt-outline" size={16} color={COLORS.secondary} />}
              />
            ) : (
              <View className="flex-row gap-2">
                <PrimaryButton
                  title="Mark Cash"
                  variant="primary"
                  compact
                  onPress={() => handleQuickMarkCash(item)}
                  className="flex-1"
                />
                <SecondaryButton
                  title="UPI / QR"
                  compact
                  onPress={() => router.push(`/receipt-modal?studentId=${item.id}`)}
                  className="flex-1"
                />
                <PrimaryButton
                  title="Remind"
                  variant="secondary"
                  compact
                  onPress={() => handleSendReminder(item)}
                  icon={<Ionicons name="logo-whatsapp" size={16} color="#FFF" />}
                  className="flex-1"
                />
              </View>
            )}
          </LessonCard>
        )}
      />
    </ScreenContainer>
  );
}
