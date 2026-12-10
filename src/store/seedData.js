import { getMonthKey, getTodayISO } from '../utils/formatters';

export function buildDemoSeedData() {
  const todayISO = getTodayISO();
  const currentMonth = getMonthKey();
  const [yr, mo] = currentMonth.split('-').map(Number);
  const prevDate = new Date(yr, mo - 2, 1);
  const prevMonth = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;

  const batches = [
    {
      id: 'batch_10maths',
      name: 'Class 10 Maths — 5 PM',
      subject: 'Mathematics',
      timing: 'Mon–Fri 5:00 PM',
      feeCycle: 'monthly',
      defaultFee: 1500,
      dueDay: 5,
      createdAt: todayISO,
    },
    {
      id: 'batch_12phy',
      name: 'Class 12 Physics — 7 PM',
      subject: 'Physics',
      timing: 'Mon–Sat 7:00 PM',
      feeCycle: 'monthly',
      defaultFee: 2200,
      dueDay: 10,
      createdAt: todayISO,
    },
  ];

  const students = [
    {
      id: 'stu_1',
      name: 'Aarav Sharma',
      parentPhone: '9876543210',
      batchId: 'batch_10maths',
      joiningDate: `${prevMonth}-03`,
      monthlyFee: 1500,
    },
    {
      id: 'stu_2',
      name: 'Ananya Verma',
      parentPhone: '9811223344',
      batchId: 'batch_10maths',
      joiningDate: `${prevMonth}-05`,
      monthlyFee: 1500,
    },
    {
      id: 'stu_3',
      name: 'Rohan Patel',
      parentPhone: '9822334455',
      batchId: 'batch_10maths',
      joiningDate: `${prevMonth}-10`,
      monthlyFee: 1500,
    },
    {
      id: 'stu_4',
      name: 'Priya Nair',
      parentPhone: '9833445566',
      batchId: 'batch_12phy',
      joiningDate: `${prevMonth}-02`,
      monthlyFee: 2200,
    },
    {
      id: 'stu_5',
      name: 'Kabir Khan',
      parentPhone: '9844556677',
      batchId: 'batch_12phy',
      joiningDate: `${prevMonth}-06`,
      monthlyFee: 2200,
    },
  ];

  const feePayments = [
    {
      id: 'pay_1',
      studentId: 'stu_1',
      batchId: 'batch_10maths',
      monthKey: currentMonth,
      amountPaid: 1500,
      method: 'upi',
      paidDateISO: todayISO,
      receiptNo: 'REC-1001',
    },
    {
      id: 'pay_2',
      studentId: 'stu_4',
      batchId: 'batch_12phy',
      monthKey: currentMonth,
      amountPaid: 2200,
      method: 'cash',
      paidDateISO: todayISO,
      receiptNo: 'REC-1002',
    },
  ];

  const attendanceLogs = {
    [`${todayISO}_batch_10maths`]: {
      id: `${todayISO}_batch_10maths`,
      dateISO: todayISO,
      batchId: 'batch_10maths',
      absentStudentIds: ['stu_3'],
      updatedAt: new Date().toISOString(),
    },
  };

  const tests = [
    {
      id: 'test_trig_1',
      title: 'Trigonometry Weekly MCQ',
      subject: 'Mathematics',
      batchId: 'batch_10maths',
      date: todayISO,
      questionCount: 25,
      totalMarks: 50,
      answerKey: '1A 2C 3B 4D 5A',
      createdAt: todayISO,
    },
  ];

  const testScores = {
    test_trig_1: {
      stu_1: 46,
      stu_2: 41,
      stu_3: 34,
    },
  };

  return {
    profile: {
      tutorName: 'Rajesh Sir',
      instituteName: 'Apex Coaching Classes',
      upiId: 'apexcoaching@okicici',
      phone: '9876500000',
    },
    batches,
    students,
    feePayments,
    attendanceLogs,
    tests,
    testScores,
  };
}
