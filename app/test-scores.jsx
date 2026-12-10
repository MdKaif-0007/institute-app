import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { FeedbackPanel } from '../src/components/FeedbackPanel';
import { LessonCard } from '../src/components/LessonCard';
import { PrimaryButton } from '../src/components/PrimaryButton';
import { ProgressBar } from '../src/components/ProgressBar';
import { ScreenContainer } from '../src/components/ScreenContainer';
import { SecondaryButton } from '../src/components/SecondaryButton';
import { ANALYTICS_EVENTS, logEvent } from '../src/services/analytics';
import { useAppStore } from '../src/store/useAppStore';
import { COLORS } from '../src/theme/tokens';
import { formatDisplayDate } from '../src/utils/formatters';
import { buildScorecardHtml, generateAndSharePdf } from '../src/utils/pdfTemplates';
import { buildScorecardMessage, sendWhatsAppMessage } from '../src/utils/whatsapp';
import { validateScoreValue } from '../src/validation/schemas';

export default function TestScoresScreen() {
  const params = useLocalSearchParams();
  const tests = useAppStore((s) => s.tests);
  const batches = useAppStore((s) => s.batches);
  const students = useAppStore((s) => s.students);
  const testScores = useAppStore((s) => s.testScores);
  const profile = useAppStore((s) => s.profile);
  const saveTestScores = useAppStore((s) => s.saveTestScores);

  const test = tests.find((t) => t.id === params.testId);
  const batch = batches.find((b) => b.id === test?.batchId);
  const batchStudents = useMemo(
    () => students.filter((s) => s.batchId === test?.batchId),
    [students, test?.batchId]
  );

  const [draftScores, setDraftScores] = useState({});
  const [errorsMap, setErrorsMap] = useState({});
  const [exportingPdf, setExportingPdf] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    if (!test) return;
    const saved = testScores[test.id] || {};
    const initial = {};
    batchStudents.forEach((s) => {
      if (saved[s.id] !== undefined) {
        initial[s.id] = String(saved[s.id]);
      }
    });
    setDraftScores(initial);
  }, [test, testScores, batchStudents]);

  if (!test) {
    return (
      <ScreenContainer edges={['bottom', 'left', 'right']}>
        <View className="flex-1 items-center justify-center">
          <Text className="text-[16px] font-bold text-textPrimary">Test not found</Text>
        </View>
      </ScreenContainer>
    );
  }

  const rankedList = useMemo(() => {
    return batchStudents
      .map((s) => {
        const val = Number(draftScores[s.id]);
        const valid =
          draftScores[s.id] !== undefined &&
          draftScores[s.id] !== '' &&
          !Number.isNaN(val);
        return valid ? { studentId: s.id, studentName: s.name, marksObtained: val } : null;
      })
      .filter(Boolean)
      .sort((a, b) => b.marksObtained - a.marksObtained);
  }, [batchStudents, draftScores]);

  const gradingProgress =
    batchStudents.length > 0 ? rankedList.length / batchStudents.length : 0;

  const handleChangeScore = (studentId, value) => {
    setSavedBanner(false);
    setDraftScores((prev) => ({ ...prev, [studentId]: value }));
    if (value === '') {
      setErrorsMap((prev) => ({ ...prev, [studentId]: null }));
      return;
    }
    const check = validateScoreValue(value, test.totalMarks);
    setErrorsMap((prev) => ({
      ...prev,
      [studentId]: check.valid ? null : check.error,
    }));
  };

  const handleSaveScores = () => {
    const cleanScores = {};
    const nextErrors = {};
    let hasError = false;

    batchStudents.forEach((s) => {
      const raw = draftScores[s.id];
      if (raw === undefined || raw === '') return;
      const check = validateScoreValue(raw, test.totalMarks);
      if (!check.valid) {
        nextErrors[s.id] = check.error;
        hasError = true;
      } else {
        cleanScores[s.id] = check.value;
      }
    });

    if (hasError) {
      setErrorsMap(nextErrors);
      Alert.alert('Check Scores', 'Fix the highlighted score errors before saving.');
      return;
    }

    saveTestScores({ testId: test.id, scoresMap: cleanScores });
    setSavedBanner(true);
  };

  const handleSharePdfScorecard = async () => {
    if (rankedList.length === 0) {
      Alert.alert('No Scores Yet', 'Enter at least one score before exporting.');
      return;
    }
    setExportingPdf(true);
    try {
      const html = buildScorecardHtml({
        instituteName: profile.instituteName || 'Coaching Institute',
        testTitle: test.title,
        subject: test.subject,
        batchName: batch?.name || 'Batch',
        dateISO: test.date,
        totalMarks: test.totalMarks,
        questionCount: test.questionCount,
        entries: rankedList,
      });
      await generateAndSharePdf(html, `${test.title}_Scorecard`);
      logEvent(ANALYTICS_EVENTS.SCORECARD_SHARED, {
        testId: test.id,
        type: 'pdf',
      });
    } catch (err) {
      Alert.alert('PDF Error', err?.message || 'Unable to generate PDF scorecard.');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleSendWhatsAppScorecard = async (student) => {
    const check = validateScoreValue(draftScores[student.id], test.totalMarks);
    if (!check.valid) {
      Alert.alert('Enter Valid Score', `Enter ${student.name}'s score first.`);
      return;
    }
    const rankIdx = rankedList.findIndex((r) => r.studentId === student.id);
    const message = buildScorecardMessage({
      studentName: student.name,
      instituteName: profile.instituteName || 'Coaching Institute',
      testTitle: test.title,
      subject: test.subject,
      dateISO: test.date,
      marksObtained: check.value,
      totalMarks: test.totalMarks,
      rank: rankIdx >= 0 ? rankIdx + 1 : null,
      totalStudents: rankedList.length,
    });
    const res = await sendWhatsAppMessage({
      phone: student.parentPhone,
      message,
    });
    if (res.ok) {
      logEvent(ANALYTICS_EVENTS.SCORECARD_SHARED, {
        testId: test.id,
        studentId: student.id,
        type: 'whatsapp',
      });
      if (res.note) Alert.alert('Shared via Fallback', res.note);
    }
  };

  return (
    <ScreenContainer edges={['bottom', 'left', 'right']} keyboardAware>
      <ScrollView
        contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
      >
        <LessonCard className="gap-2">
          <Text className="text-[21px] font-extrabold text-textPrimary">{test.title}</Text>
          <Text className="text-[13px] font-medium text-textSecondary">
            {test.subject} • {batch?.name || 'Batch'} • {formatDisplayDate(test.date)}
          </Text>
          <Text className="text-[13px] font-extrabold text-purplePressed">
            {test.questionCount} Questions • Max {test.totalMarks} Marks
          </Text>
          <ProgressBar
            progress={gradingProgress}
            label="Grading progress"
            valueText={`${rankedList.length} of ${batchStudents.length}`}
            color="purple"
            className="mt-1"
          />
          {test.answerKey ? (
            <View className="mt-1 rounded-xl border border-border bg-surface p-3">
              <Text className="text-[11px] font-extrabold text-textSecondary">
                Answer Key:
              </Text>
              <Text className="mt-0.5 text-[13px] font-medium text-textPrimary">
                {test.answerKey}
              </Text>
            </View>
          ) : null}
        </LessonCard>

        {batchStudents.map((student) => {
          const raw = draftScores[student.id] ?? '';
          const error = errorsMap[student.id];
          const num = Number(raw);
          const pct =
            raw !== '' && !error && test.totalMarks > 0
              ? `${Math.round((num / test.totalMarks) * 100)}%`
              : null;

          return (
            <LessonCard key={student.id} className="flex-row items-center gap-3 p-3.5">
              <View className="flex-1">
                <Text className="text-[16px] font-extrabold text-textPrimary">
                  {student.name}
                </Text>
                <Text className="text-[13px] font-semibold text-textSecondary">
                  {pct ? `Score: ${pct}` : `Out of ${test.totalMarks}`}
                </Text>
                {error ? (
                  <Text className="mt-0.5 text-[12px] font-bold text-dangerPressed">
                    {error}
                  </Text>
                ) : null}
              </View>

              <TextInput
                value={raw}
                onChangeText={(val) => handleChangeScore(student.id, val)}
                placeholder="Marks"
                placeholderTextColor={COLORS.textDisabled}
                keyboardType="numeric"
                accessibilityLabel={`Marks for ${student.name}`}
                className={`min-h-[48px] w-[80px] rounded-xl border-2 text-center text-[16px] font-extrabold text-textPrimary ${
                  error ? 'border-danger bg-dangerTint' : 'border-border bg-surface'
                }`}
              />

              <Pressable
                onPress={() => handleSendWhatsAppScorecard(student)}
                className="h-[48px] w-[48px] items-center justify-center rounded-xl border-2 border-primary/40 bg-primaryTint"
                accessibilityRole="button"
                accessibilityLabel={`Send scorecard to ${student.name}'s parent`}
              >
                <Ionicons name="logo-whatsapp" size={21} color={COLORS.primaryPressed} />
              </Pressable>
            </LessonCard>
          );
        })}

        {savedBanner ? (
          <FeedbackPanel
            variant="success"
            title="Scores saved!"
            message="Share individual scorecards on WhatsApp or export the batch scorecard PDF below."
          />
        ) : null}

        <View className="mt-2 gap-3">
          <PrimaryButton
            title="Save all scores"
            onPress={handleSaveScores}
            icon={<Ionicons name="save-outline" size={18} color="#FFF" />}
          />
          <SecondaryButton
            title="Share batch scorecard PDF"
            onPress={handleSharePdfScorecard}
            loading={exportingPdf}
            icon={<Ionicons name="document-text-outline" size={18} color={COLORS.secondary} />}
          />
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
