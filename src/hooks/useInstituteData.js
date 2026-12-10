import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAppStore } from '../store/useAppStore';
import { getMonthKey, getStudentFeeStatus, getTodayISO } from '../utils/formatters';

export const QUERY_KEYS = {
  dashboard: ['dashboard'],
  students: ['students'],
  fees: ['fees'],
  attendance: ['attendance'],
  tests: ['tests'],
};

export function useDashboardSummaryQuery() {
  const batches = useAppStore((s) => s.batches);
  const students = useAppStore((s) => s.students);
  const feePayments = useAppStore((s) => s.feePayments);
  const attendanceLogs = useAppStore((s) => s.attendanceLogs);
  const tests = useAppStore((s) => s.tests);
  const monthKey = getMonthKey();
  const todayISO = getTodayISO();

  return useQuery({
    queryKey: [
      ...QUERY_KEYS.dashboard,
      batches.length,
      students.length,
      feePayments.length,
      Object.keys(attendanceLogs).length,
      tests.length,
    ],
    queryFn: () => {
      const batchMap = Object.fromEntries(batches.map((b) => [b.id, b]));
      let collected = 0;
      let pending = 0;
      let overdueCount = 0;

      students.forEach((student) => {
        const batch = batchMap[student.batchId];
        const statusInfo = getStudentFeeStatus({
          student,
          batch,
          feePayments,
          monthKey,
        });
        if (statusInfo.status === 'paid') {
          collected += Number(statusInfo.payment?.amountPaid || 0);
        } else {
          pending += statusInfo.amountDue;
          if (statusInfo.status === 'overdue') overdueCount += 1;
        }
      });

      const attendanceMarkedToday = batches.filter(
        (b) => Boolean(attendanceLogs[`${todayISO}_${b.id}`])
      ).length;

      return {
        totalBatches: batches.length,
        totalStudents: students.length,
        collectedThisMonth: collected,
        pendingThisMonth: pending,
        overdueCount,
        attendanceMarkedToday,
        totalTests: tests.length,
        monthKey,
        todayISO,
      };
    },
    staleTime: 1000 * 30,
  });
}

export function useStudentsRosterQuery({ search = '', batchId = 'all', monthKey = getMonthKey() } = {}) {
  const students = useAppStore((s) => s.students);
  const batches = useAppStore((s) => s.batches);
  const feePayments = useAppStore((s) => s.feePayments);

  return useQuery({
    queryKey: [
      ...QUERY_KEYS.students,
      search,
      batchId,
      monthKey,
      students,
      batches,
      feePayments,
    ],
    queryFn: () => {
      const batchMap = Object.fromEntries(batches.map((b) => [b.id, b]));
      const q = search.trim().toLowerCase();

      return students
        .filter((s) => (batchId === 'all' ? true : s.batchId === batchId))
        .filter((s) => {
          if (!q) return true;
          return (
            s.name.toLowerCase().includes(q) ||
            s.parentPhone.includes(q)
          );
        })
        .map((student) => {
          const batch = batchMap[student.batchId];
          const feeStatus = getStudentFeeStatus({
            student,
            batch,
            feePayments,
            monthKey,
          });
          return {
            ...student,
            batchName: batch?.name || 'Unassigned',
            feeStatus: feeStatus.status,
            amountDue: feeStatus.amountDue,
            dueDateISO: feeStatus.dueDateISO,
            payment: feeStatus.payment,
          };
        });
    },
    staleTime: 1000 * 15,
  });
}

export function useInvalidateInstituteQueries() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboard });
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.students });
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.fees });
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.attendance });
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.tests });
  };
}

export function useMarkFeePaidMutation() {
  const markFeePaid = useAppStore((s) => s.markFeePaid);
  const invalidateAll = useInvalidateInstituteQueries();

  return useMutation({
    mutationFn: async (payload) => markFeePaid(payload),
    onSuccess: () => invalidateAll(),
  });
}

export function useSaveAttendanceMutation() {
  const saveAttendance = useAppStore((s) => s.saveAttendance);
  const invalidateAll = useInvalidateInstituteQueries();

  return useMutation({
    mutationFn: async (payload) => saveAttendance(payload),
    onSuccess: () => invalidateAll(),
  });
}

export function useUpsertStudentMutation() {
  const upsertStudent = useAppStore((s) => s.upsertStudent);
  const invalidateAll = useInvalidateInstituteQueries();

  return useMutation({
    mutationFn: async (payload) => upsertStudent(payload),
    onSuccess: () => invalidateAll(),
  });
}

export function useUpsertBatchMutation() {
  const upsertBatch = useAppStore((s) => s.upsertBatch);
  const invalidateAll = useInvalidateInstituteQueries();

  return useMutation({
    mutationFn: async (payload) => upsertBatch(payload),
    onSuccess: () => invalidateAll(),
  });
}

export function useCreateTestMutation() {
  const createTest = useCreateTestFn();
  const invalidateAll = useInvalidateInstituteQueries();

  return useMutation({
    mutationFn: async (payload) => createTest(payload),
    onSuccess: () => invalidateAll(),
  });
}

function useCreateTestFn() {
  return useAppStore((s) => s.createTest);
}
