import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { ANALYTICS_EVENTS, logEvent } from '../services/analytics';
import { flushQueueItems } from '../services/offlineQueue';
import { generateId, getMonthKey, getTodayISO } from '../utils/formatters';
import { buildDemoSeedData } from './seedData';

const INITIAL_PROFILE = {
  tutorName: '',
  instituteName: '',
  upiId: '',
  phone: '',
};

function makeSyncOp(collection, docId, action, payload) {
  return {
    id: generateId('sync'),
    collection,
    docId,
    action,
    payload,
    createdAt: new Date().toISOString(),
  };
}

export const useAppStore = create(
  persist(
    (set, get) => ({
      onboardingCompleted: false,
      profile: INITIAL_PROFILE,
      batches: [],
      students: [],
      attendanceLogs: {},
      feePayments: [],
      tests: [],
      testScores: {},
      syncQueue: [],
      isPro: false,
      subscriptionPlan: null,
      isOnline: true,
      simulateOffline: false,
      isSyncing: false,
      lastSyncedAt: null,
      selectedBatchFilter: 'all',

      setSelectedBatchFilter: (batchId) => set({ selectedBatchFilter: batchId }),

      setNetworkOnline: (online) => {
        set({ isOnline: Boolean(online) });
        if (online && !get().simulateOffline) {
          get().flushSyncQueue();
        }
      },

      setSimulateOffline: (val) => {
        set({ simulateOffline: Boolean(val) });
        if (!val && get().isOnline) {
          get().flushSyncQueue();
        }
      },

      completeOnboarding: ({ profile, initialBatches }) => {
        const createdBatches = (initialBatches || []).map((b) => ({
          ...b,
          id: b.id || generateId('batch'),
          createdAt: getTodayISO(),
        }));

        const syncOps = [
          makeSyncOp('profile', 'tutor', 'upsert', profile),
          ...createdBatches.map((b) => makeSyncOp('batches', b.id, 'upsert', b)),
        ];

        set((state) => ({
          onboardingCompleted: true,
          profile: { ...INITIAL_PROFILE, ...profile },
          batches: createdBatches,
          syncQueue: [...state.syncQueue, ...syncOps],
        }));

        logEvent(ANALYTICS_EVENTS.ONBOARDING_COMPLETED, {
          batchesCount: createdBatches.length,
        });
        createdBatches.forEach((b) =>
          logEvent(ANALYTICS_EVENTS.BATCH_CREATED, { batchId: b.id, feeCycle: b.feeCycle })
        );
        get().flushSyncQueue();
      },

      updateProfile: (partialProfile) => {
        const nextProfile = { ...get().profile, ...partialProfile };
        set((state) => ({
          profile: nextProfile,
          syncQueue: [
            ...state.syncQueue,
            makeSyncOp('profile', 'tutor', 'upsert', nextProfile),
          ],
        }));
        get().flushSyncQueue();
      },

      upsertBatch: (batchInput) => {
        const isEdit = Boolean(batchInput.id);
        const batch = {
          ...batchInput,
          id: batchInput.id || generateId('batch'),
          createdAt: batchInput.createdAt || getTodayISO(),
        };

        set((state) => ({
          batches: isEdit
            ? state.batches.map((b) => (b.id === batch.id ? batch : b))
            : [...state.batches, batch],
          syncQueue: [...state.syncQueue, makeSyncOp('batches', batch.id, 'upsert', batch)],
        }));

        if (!isEdit) {
          logEvent(ANALYTICS_EVENTS.BATCH_CREATED, { batchId: batch.id, feeCycle: batch.feeCycle });
        }
        get().flushSyncQueue();
        return batch;
      },

      upsertStudent: (studentInput) => {
        const isEdit = Boolean(studentInput.id);
        const student = {
          ...studentInput,
          id: studentInput.id || generateId('stu'),
        };

        set((state) => ({
          students: isEdit
            ? state.students.map((s) => (s.id === student.id ? student : s))
            : [...state.students, student],
          syncQueue: [...state.syncQueue, makeSyncOp('students', student.id, 'upsert', student)],
        }));

        if (!isEdit) {
          logEvent(ANALYTICS_EVENTS.STUDENT_ADDED, {
            studentId: student.id,
            batchId: student.batchId,
          });
        }
        get().flushSyncQueue();
        return student;
      },

      deleteStudent: (studentId) => {
        set((state) => ({
          students: state.students.filter((s) => s.id !== studentId),
          feePayments: state.feePayments.filter((p) => p.studentId !== studentId),
          syncQueue: [
            ...state.syncQueue,
            makeSyncOp('students', studentId, 'delete', { id: studentId }),
          ],
        }));
        get().flushSyncQueue();
      },

      saveAttendance: ({ dateISO, batchId, absentStudentIds }) => {
        const key = `${dateISO}_${batchId}`;
        const record = {
          id: key,
          dateISO,
          batchId,
          absentStudentIds: [...absentStudentIds],
          updatedAt: new Date().toISOString(),
        };

        set((state) => ({
          attendanceLogs: {
            ...state.attendanceLogs,
            [key]: record,
          },
          syncQueue: [...state.syncQueue, makeSyncOp('attendance', key, 'upsert', record)],
        }));

        logEvent(ANALYTICS_EVENTS.ATTENDANCE_SAVED, {
          batchId,
          dateISO,
          absentCount: absentStudentIds.length,
        });
        get().flushSyncQueue();
        return record;
      },

      markFeePaid: ({
        studentId,
        batchId,
        monthKey = getMonthKey(),
        amountPaid,
        method = 'cash',
      }) => {
        const existing = get().feePayments.find(
          (p) => p.studentId === studentId && p.monthKey === monthKey
        );
        if (existing) return existing;

        const payment = {
          id: generateId('pay'),
          studentId,
          batchId,
          monthKey,
          amountPaid: Number(amountPaid),
          method,
          paidDateISO: getTodayISO(),
          receiptNo: `REC-${Math.floor(1000 + Math.random() * 9000)}`,
        };

        set((state) => ({
          feePayments: [payment, ...state.feePayments],
          syncQueue: [...state.syncQueue, makeSyncOp('feePayments', payment.id, 'upsert', payment)],
        }));

        logEvent(ANALYTICS_EVENTS.FEE_MARKED_PAID, {
          studentId,
          method,
          amountPaid: payment.amountPaid,
          monthKey,
        });
        get().flushSyncQueue();
        return payment;
      },

      unmarkFeePaid: (paymentId) => {
        set((state) => ({
          feePayments: state.feePayments.filter((p) => p.id !== paymentId),
          syncQueue: [
            ...state.syncQueue,
            makeSyncOp('feePayments', paymentId, 'delete', { id: paymentId }),
          ],
        }));
        get().flushSyncQueue();
      },

      createTest: (testInput) => {
        const test = {
          ...testInput,
          id: generateId('test'),
          createdAt: getTodayISO(),
        };

        set((state) => ({
          tests: [test, ...state.tests],
          syncQueue: [...state.syncQueue, makeSyncOp('tests', test.id, 'upsert', test)],
        }));

        logEvent(ANALYTICS_EVENTS.TEST_CREATED, {
          testId: test.id,
          batchId: test.batchId,
          totalMarks: test.totalMarks,
        });
        get().flushSyncQueue();
        return test;
      },

      saveTestScores: ({ testId, scoresMap }) => {
        set((state) => ({
          testScores: {
            ...state.testScores,
            [testId]: { ...(state.testScores[testId] || {}), ...scoresMap },
          },
          syncQueue: [
            ...state.syncQueue,
            makeSyncOp('testScores', testId, 'upsert', { testId, scoresMap }),
          ],
        }));
        get().flushSyncQueue();
      },

      setProStatus: (isPro, planId = null) =>
        set({
          isPro: Boolean(isPro),
          subscriptionPlan: isPro ? planId : null,
        }),

      loadDemoData: () => {
        const demo = buildDemoSeedData();
        set({
          onboardingCompleted: true,
          profile: demo.profile,
          batches: demo.batches,
          students: demo.students,
          feePayments: demo.feePayments,
          attendanceLogs: demo.attendanceLogs,
          tests: demo.tests,
          testScores: demo.testScores,
          syncQueue: [],
        });
      },

      resetAllData: () =>
        set({
          onboardingCompleted: false,
          profile: INITIAL_PROFILE,
          batches: [],
          students: [],
          attendanceLogs: {},
          feePayments: [],
          tests: [],
          testScores: {},
          syncQueue: [],
          isPro: false,
          subscriptionPlan: null,
          simulateOffline: false,
          selectedBatchFilter: 'all',
        }),

      flushSyncQueue: async () => {
        const state = get();
        if (state.isSyncing || !state.isOnline || state.simulateOffline) {
          return { syncedCount: 0, skipped: true };
        }
        if (!state.syncQueue.length) {
          return { syncedCount: 0, skipped: false };
        }

        set({ isSyncing: true });
        try {
          const result = await flushQueueItems(state.syncQueue);
          set({
            syncQueue: result.remaining,
            isSyncing: false,
            lastSyncedAt:
              result.syncedCount > 0 ? new Date().toISOString() : get().lastSyncedAt,
          });
          return result;
        } catch {
          set({ isSyncing: false });
          return { syncedCount: 0, skipped: false };
        }
      },
    }),
    {
      name: 'coachdesk-app-storage-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        onboardingCompleted: state.onboardingCompleted,
        profile: state.profile,
        batches: state.batches,
        students: state.students,
        attendanceLogs: state.attendanceLogs,
        feePayments: state.feePayments,
        tests: state.tests,
        testScores: state.testScores,
        syncQueue: state.syncQueue,
        isPro: state.isPro,
        subscriptionPlan: state.subscriptionPlan,
        lastSyncedAt: state.lastSyncedAt,
      }),
    }
  )
);
