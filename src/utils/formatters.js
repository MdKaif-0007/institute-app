/**
 * Currency, date, phone, and billing status helpers.
 */

export function formatINR(amount) {
  const num = Number(amount || 0);
  return `₹${num.toLocaleString('en-IN')}`;
}

export function getTodayISO(referenceDate = new Date()) {
  const y = referenceDate.getFullYear();
  const m = String(referenceDate.getMonth() + 1).padStart(2, '0');
  const d = String(referenceDate.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMonthKey(referenceDate = new Date()) {
  const y = referenceDate.getFullYear();
  const m = String(referenceDate.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function formatMonthLabel(monthKey) {
  const [year, month] = String(monthKey || getMonthKey()).split('-');
  const date = new Date(Number(year), Number(month) - 1, 1);
  return date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

export function formatDisplayDate(isoDate) {
  if (!isoDate) return '-';
  const parts = String(isoDate).split('-');
  if (parts.length !== 3) return isoDate;
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function toWhatsAppPhone(tenDigitPhone) {
  const digits = String(tenDigitPhone || '').replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

/**
 * Computes the student's fee status for a given billing month ('YYYY-MM').
 * Returns { status: 'paid' | 'due' | 'overdue', payment, dueDateISO }.
 */
export function getStudentFeeStatus({
  student,
  batch,
  feePayments = [],
  monthKey = getMonthKey(),
  referenceDate = new Date(),
}) {
  const payment = feePayments.find(
    (p) => p.studentId === student.id && p.monthKey === monthKey
  );

  const dueDay = Number(batch?.dueDay || 5);
  const [yStr, mStr] = monthKey.split('-');
  const paddedDay = String(Math.min(28, Math.max(1, dueDay))).padStart(2, '0');
  const dueDateISO = `${yStr}-${mStr}-${paddedDay}`;

  if (payment) {
    return {
      status: 'paid',
      payment,
      dueDateISO,
      amountDue: 0,
    };
  }

  const todayISO = getTodayISO(referenceDate);
  const currentMonthKey = getMonthKey(referenceDate);

  let isOverdue = false;
  if (monthKey < currentMonthKey) {
    isOverdue = true;
  } else if (monthKey === currentMonthKey && todayISO > dueDateISO) {
    isOverdue = true;
  }

  return {
    status: isOverdue ? 'overdue' : 'due',
    payment: null,
    dueDateISO,
    amountDue: Number(student.monthlyFee || batch?.defaultFee || 0),
  };
}

export function generateId(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
