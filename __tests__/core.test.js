// Mock react-native & purchases before importing modules under test
jest.mock('react-native', () => ({
  Linking: {
    canOpenURL: jest.fn(async () => false),
    openURL: jest.fn(async () => {}),
  },
  Share: {
    share: jest.fn(async () => ({})),
  },
  Platform: { OS: 'android' },
}));

jest.mock('react-native-purchases', () => ({
  configure: jest.fn(),
  getOfferings: jest.fn(async () => ({})),
  purchasePackage: jest.fn(),
  restorePurchases: jest.fn(),
}));

const {
  normalizeIndianPhone,
  onboardingSchema,
  batchSchema,
  studentSchema,
  testSchema,
  validateScoreValue,
} = require('../src/validation/schemas');
const { zodResolver } = require('@hookform/resolvers/zod');
const {
  formatINR,
  getStudentFeeStatus,
  toWhatsAppPhone,
} = require('../src/utils/formatters');
const { buildUpiUri } = require('../src/utils/upi');
const {
  buildFeeReminderMessage,
  buildAbsenceAlertMessage,
  buildScorecardMessage,
} = require('../src/utils/whatsapp');
const { flushQueueItems } = require('../src/services/offlineQueue');
const { canAddBatch, canAddStudent } = require('../src/services/purchases');

describe('Zod schemas & React Hook Form resolver', () => {
  test('normalizes Indian phone numbers with +91, 0, and spaces', () => {
    expect(normalizeIndianPhone('+91 98765-43210')).toBe('9876543210');
    expect(normalizeIndianPhone('09876543210')).toBe('9876543210');
    expect(toWhatsAppPhone('9876543210')).toBe('919876543210');
  });

  test('validates onboarding, batch, student, and test schemas', async () => {
    const profile = onboardingSchema.parse({
      tutorName: 'Rajesh Sir',
      instituteName: 'Apex Maths',
      upiId: 'apex@okicici',
      phone: '+91 9876543210',
    });
    expect(profile.phone).toBe('9876543210');

    const batch = batchSchema.parse({
      name: 'Class 10 Maths — 5 PM',
      subject: 'Maths',
      timing: 'Mon-Fri 5 PM',
      feeCycle: 'monthly',
      defaultFee: '1500',
      dueDay: '5',
    });
    expect(batch.defaultFee).toBe(1500);

    const student = studentSchema.parse({
      name: 'Aarav Sharma',
      parentPhone: '98765 43210',
      batchId: 'batch_1',
      joiningDate: '2026-12-01',
      monthlyFee: '1500',
    });
    expect(student.parentPhone).toBe('9876543210');

    const resolver = zodResolver(studentSchema);
    const resolved = await resolver(
      {
        name: 'A',
        parentPhone: '12345',
        batchId: '',
        joiningDate: 'bad-date',
        monthlyFee: '0',
      },
      {},
      { fields: {}, shouldUseNativeValidation: false }
    );
    expect(Object.keys(resolved.errors).length).toBeGreaterThanOrEqual(4);

    const testObj = testSchema.parse({
      title: 'Trig MCQ',
      subject: 'Maths',
      batchId: 'batch_1',
      date: '2026-12-02',
      questionCount: '25',
      totalMarks: '50',
    });
    expect(testObj.totalMarks).toBe(50);
  });

  test('validates MCQ score bounds', () => {
    expect(validateScoreValue('45', 50)).toEqual({ valid: true, value: 45 });
    expect(validateScoreValue('55', 50).valid).toBe(false);
    expect(validateScoreValue('-1', 50).valid).toBe(false);
  });
});

describe('Fee ledger status, UPI URI, and WhatsApp message builders', () => {
  const batch = { id: 'b1', defaultFee: 1500, dueDay: 5 };
  const student = { id: 's1', name: 'Aarav', batchId: 'b1', monthlyFee: 1500 };

  test('marks student paid, due, or overdue accurately', () => {
    const paid = getStudentFeeStatus({
      student,
      batch,
      feePayments: [{ id: 'p1', studentId: 's1', monthKey: '2026-12', amountPaid: 1500 }],
      monthKey: '2026-12',
      referenceDate: new Date(2026, 11, 10),
    });
    expect(paid.status).toBe('paid');

    const due = getStudentFeeStatus({
      student,
      batch,
      feePayments: [],
      monthKey: '2026-12',
      referenceDate: new Date(2026, 11, 3),
    });
    expect(due.status).toBe('due');
    expect(due.amountDue).toBe(1500);

    const overdue = getStudentFeeStatus({
      student,
      batch,
      feePayments: [],
      monthKey: '2026-12',
      referenceDate: new Date(2026, 11, 8),
    });
    expect(overdue.status).toBe('overdue');
  });

  test('builds valid NPCI UPI URI and formatted WhatsApp messages', () => {
    const uri = buildUpiUri({
      upiId: 'apex@okicici',
      payeeName: 'Apex Maths',
      amount: 1500,
      note: 'Dec Fee',
    });
    expect(uri).toContain('upi://pay?');
    expect(uri).toContain('pa=apex%40okicici');
    expect(uri).toContain('am=1500.00');

    const reminder = buildFeeReminderMessage({
      studentName: 'Aarav',
      instituteName: 'Apex Maths',
      amountDue: 1500,
      dueDateISO: '2026-12-05',
      monthKey: '2026-12',
      upiId: 'apex@okicici',
      tutorName: 'Rajesh Sir',
    });
    expect(reminder).toContain('Aarav');
    expect(reminder).toContain(formatINR(1500));
    expect(reminder).toContain('apex@okicici');

    const absent = buildAbsenceAlertMessage({
      studentName: 'Rohan',
      batchName: 'Class 10 Maths',
      dateISO: '2026-12-02',
      instituteName: 'Apex Maths',
    });
    expect(absent).toContain('ABSENT');

    const scorecard = buildScorecardMessage({
      studentName: 'Aarav',
      instituteName: 'Apex Maths',
      testTitle: 'Trig MCQ',
      subject: 'Maths',
      dateISO: '2026-12-02',
      marksObtained: 45,
      totalMarks: 50,
      rank: 1,
      totalStudents: 10,
    });
    expect(scorecard).toContain('45 / 50');
    expect(scorecard).toContain('90%');
    expect(scorecard).toContain('#1 of 10');
  });
});

describe('Offline FIFO sync queue & free tier gating', () => {
  test('flushes queued operations in order and stops safely on failure', async () => {
    const queue = [
      { id: '1', collection: 'students', docId: 's1' },
      { id: '2', collection: 'attendance', docId: 'a1' },
      { id: '3', collection: 'feePayments', docId: 'p1' },
    ];
    let calls = 0;
    const partialFailSync = async (item) => {
      calls += 1;
      if (item.id === '2') throw new Error('Network dropped');
    };

    const res = await flushQueueItems(queue, partialFailSync);
    expect(calls).toBe(2);
    expect(res.syncedCount).toBe(1);
    expect(res.remaining.map((i) => i.id)).toEqual(['2', '3']);
    expect(res.errors).toHaveLength(1);
  });

  test('enforces free tier limits until Pro is active', () => {
    expect(canAddBatch({ batchesCount: 0, isPro: false })).toBe(true);
    expect(canAddBatch({ batchesCount: 1, isPro: false })).toBe(false);
    expect(canAddBatch({ batchesCount: 5, isPro: true })).toBe(true);

    expect(canAddStudent({ studentsCount: 14, isPro: false })).toBe(true);
    expect(canAddStudent({ studentsCount: 15, isPro: false })).toBe(false);
    expect(canAddStudent({ studentsCount: 100, isPro: true })).toBe(true);
  });
});
