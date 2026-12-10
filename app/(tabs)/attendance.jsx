import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, Text, View } from 'react-native';
import { AnswerOption } from '../../src/components/AnswerOption';
import { Badge } from '../../src/components/Badge';
import { BatchSelector } from '../../src/components/BatchSelector';
import { FeedbackPanel } from '../../src/components/FeedbackPanel';
import { LessonCard } from '../../src/components/LessonCard';
import { PrimaryButton } from '../../src/components/PrimaryButton';
import { ProgressBar } from '../../src/components/ProgressBar';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { useSaveAttendanceMutation } from '../../src/hooks/useInstituteData';
import { ANALYTICS_EVENTS, logEvent } from '../../src/services/analytics';
import { useAppStore } from '../../src/store/useAppStore';
import { COLORS } from '../../src/theme/tokens';
import { formatDisplayDate, getTodayISO } from '../../src/utils/formatters';
import { buildAbsenceAlertMessage, sendWhatsAppMessage } from '../../src/utils/whatsapp';

export default function AttendanceScreen() {
  const params = useLocalSearchParams();
  const batches = useAppStore((s) => s.batches);
  const students = useAppStore((s) => s.students);
  const attendanceLogs = useAppStore((s) => s.attendanceLogs);
  const profile = useAppStore((s) => s.profile);
  const saveMutation = useSaveAttendanceMutation();

  const todayISO = getTodayISO();
  const [selectedBatchId, setSelectedBatchId] = useState(
    params.batchId || batches[0]?.id || ''
  );

  useEffect(() => {
    if (params.batchId && batches.some((b) => b.id === params.batchId)) {
      setSelectedBatchId(params.batchId);
    } else if (!selectedBatchId && batches[0]?.id) {
      setSelectedBatchId(batches[0].id);
    }
  }, [params.batchId, batches, selectedBatchId]);

  const activeBatch = batches.find((b) => b.id === selectedBatchId) || batches[0];
  const batchStudents = useMemo(
    () => students.filter((s) => s.batchId === activeBatch?.id),
    [students, activeBatch?.id]
  );

  const savedLog = activeBatch ? attendanceLogs[`${todayISO}_${activeBatch.id}`] : null;
  const [absentIds, setAbsentIds] = useState([]);
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    setAbsentIds(savedLog?.absentStudentIds || []);
    setJustSaved(false);
  }, [activeBatch?.id, savedLog]);

  const toggleAbsent = (studentId) => {
    setJustSaved(false);
    setAbsentIds((prev) =>
      prev.includes(studentId)
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId]
    );
  };

  const handleSave = async () => {
    if (!activeBatch) return;
    await saveMutation.mutateAsync({
      dateISO: todayISO,
      batchId: activeBatch.id,
      absentStudentIds: absentIds,
    });
    setJustSaved(true);
  };

  const handleSendAbsentAlert = async (student) => {
    const message = buildAbsenceAlertMessage({
      studentName: student.name,
      batchName: activeBatch?.name || 'Batch',
      dateISO: todayISO,
      instituteName: profile.instituteName || 'Coaching Institute',
      tutorName: profile.tutorName,
    });

    const result = await sendWhatsAppMessage({
      phone: student.parentPhone,
      message,
    });

    if (result.ok) {
      logEvent(ANALYTICS_EVENTS.ABSENT_ALERT_SENT, {
        studentId: student.id,
        channel: result.channel,
      });
      if (result.note) {
        Alert.alert('Shared via Fallback', result.note);
      }
    } else {
      Alert.alert('Could not send', result.message);
    }
  };

  const presentCount = batchStudents.length - absentIds.length;
  const presentRatio = batchStudents.length > 0 ? presentCount / batchStudents.length : 0;

  return (
    <ScreenContainer>
      <View className="border-b-2 border-border bg-white px-5 pb-3 pt-3">
        <View className="mb-2 flex-row items-center justify-between">
          <View>
            <Text className="text-[26px] font-extrabold text-textPrimary">Attendance</Text>
            <Text className="text-[13px] font-semibold text-textSecondary">
              {formatDisplayDate(todayISO)} • Tap any student to mark absent
            </Text>
          </View>
          {savedLog ? <Badge label="Saved" variant="present" /> : null}
        </View>

        <BatchSelector
          batches={batches}
          selectedBatchId={activeBatch?.id}
          onSelect={setSelectedBatchId}
          includeAll={false}
        />

        <ProgressBar
          progress={presentRatio}
          label={`${presentCount} Present • ${absentIds.length} Absent`}
          valueText={`${batchStudents.length} total`}
          color={absentIds.length > 0 ? 'secondary' : 'primary'}
          heightClass="h-3"
          className="mt-2"
        />
      </View>

      <FlatList
        data={batchStudents}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 20, gap: 10, paddingBottom: 110 }}
        ListEmptyComponent={
          <LessonCard tone="soft" className="items-center py-10">
            <Text className="text-[16px] font-extrabold text-textPrimary">
              No students in this batch yet
            </Text>
            <Text className="mt-1 text-[13px] font-medium text-textSecondary">
              Enroll students in the Students tab first.
            </Text>
          </LessonCard>
        }
        renderItem={({ item }) => {
          const isAbsent = absentIds.includes(item.id);
          return (
            <View className="gap-1.5">
              <AnswerOption
                label={item.name}
                subtitle={`+91 ${item.parentPhone}`}
                state={isAbsent ? 'incorrect' : 'correct'}
                onPress={() => toggleAbsent(item.id)}
                accessibilityLabel={`${item.name}, currently marked ${
                  isAbsent ? 'absent' : 'present'
                }. Tap to toggle.`}
                rightSlot={
                  <Badge
                    label={isAbsent ? 'ABSENT' : 'PRESENT'}
                    variant={isAbsent ? 'absent' : 'present'}
                  />
                }
              />

              {isAbsent ? (
                <Pressable
                  onPress={() => handleSendAbsentAlert(item)}
                  accessibilityRole="button"
                  accessibilityLabel={`Send absent alert on WhatsApp for ${item.name}`}
                  className="min-h-[44px] flex-row items-center justify-center gap-2 rounded-xl border-2 border-primary/30 bg-primaryTint px-3"
                >
                  <Ionicons name="logo-whatsapp" size={17} color={COLORS.primaryPressed} />
                  <Text className="text-[13px] font-extrabold text-primaryPressed">
                    Send absent alert to parent on WhatsApp
                  </Text>
                </Pressable>
              ) : null}
            </View>
          );
        }}
      />

      <View className="gap-2.5 border-t-2 border-border bg-white px-5 py-3.5">
        {justSaved ? (
          <FeedbackPanel
            variant="success"
            title="Attendance saved!"
            message={
              absentIds.length > 0
                ? `${presentCount} present, ${absentIds.length} absent. Tap any absent alert above to message parents.`
                : `Great turnout — all ${presentCount} students marked present!`
            }
          />
        ) : null}
        <PrimaryButton
          title={savedLog ? 'Update attendance' : 'Save attendance'}
          variant="primary"
          onPress={handleSave}
          loading={saveMutation.isPending}
          disabled={batchStudents.length === 0}
          icon={<Ionicons name="checkmark-done-circle" size={20} color="#FFF" />}
        />
      </View>
    </ScreenContainer>
  );
}
