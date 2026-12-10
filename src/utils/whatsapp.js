import { Linking, Share } from 'react-native';
import { formatDisplayDate, formatINR, formatMonthLabel, toWhatsAppPhone } from './formatters';
import { buildUpiUri } from './upi';

export function buildFeeReminderMessage({
  studentName,
  instituteName,
  amountDue,
  dueDateISO,
  monthKey,
  upiId,
  tutorName,
}) {
  const monthLabel = formatMonthLabel(monthKey);
  const dueText = formatDisplayDate(dueDateISO);
  const lines = [
    `Hello Parent,`,
    `Gentle fee reminder from *${instituteName}* for *${studentName}*.`,
    ``,
    `• Month: ${monthLabel}`,
    `• Amount Due: *${formatINR(amountDue)}*`,
    `• Due Date: ${dueText}`,
  ];

  if (upiId) {
    const upiUri = buildUpiUri({
      upiId,
      payeeName: instituteName,
      amount: amountDue,
      note: `${studentName} ${monthLabel} Fee`,
    });
    lines.push(``);
    lines.push(`Pay via UPI ID: *${upiId}*`);
    if (upiUri) {
      lines.push(`UPI Link: ${upiUri}`);
    }
  }

  lines.push(``);
  lines.push(`Please share a screenshot once paid. Thank you!`);
  if (tutorName) {
    lines.push(`— ${tutorName}`);
  }
  return lines.join('\n');
}

export function buildPaymentConfirmationMessage({
  studentName,
  instituteName,
  amountPaid,
  paidDateISO,
  monthKey,
  method,
  receiptNo,
}) {
  return [
    `Payment Received — *${instituteName}*`,
    ``,
    `Thank you! Fee payment confirmed for *${studentName}*.`,
    `• Month: ${formatMonthLabel(monthKey)}`,
    `• Amount Paid: *${formatINR(amountPaid)}* (${String(method || 'Cash').toUpperCase()})`,
    `• Date: ${formatDisplayDate(paidDateISO)}`,
    receiptNo ? `• Receipt No: ${receiptNo}` : null,
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildAbsenceAlertMessage({
  studentName,
  batchName,
  dateISO,
  instituteName,
  tutorName,
}) {
  return [
    `Attendance Alert — *${instituteName}*`,
    ``,
    `Dear Parent, *${studentName}* was marked *ABSENT* for *${batchName}* on ${formatDisplayDate(dateISO)}.`,
    `Please let us know if everything is okay.`,
    tutorName ? `— ${tutorName}` : null,
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildScorecardMessage({
  studentName,
  instituteName,
  testTitle,
  subject,
  dateISO,
  marksObtained,
  totalMarks,
  rank,
  totalStudents,
}) {
  const pct = totalMarks > 0 ? Math.round((marksObtained / totalMarks) * 100) : 0;
  const lines = [
    `Test Scorecard — *${instituteName}*`,
    ``,
    `Student: *${studentName}*`,
    `Test: ${testTitle} (${subject})`,
    `Date: ${formatDisplayDate(dateISO)}`,
    `Score: *${marksObtained} / ${totalMarks}* (${pct}%)`,
  ];
  if (rank && totalStudents) {
    lines.push(`Batch Rank: #${rank} of ${totalStudents}`);
  }
  lines.push(``, `Keep practicing!`);
  return lines.join('\n');
}

/**
 * Opens WhatsApp with a pre-filled message for a parent phone number.
 * Falls back cleanly to wa.me URL or system Share sheet if WhatsApp is not installed.
 */
export async function sendWhatsAppMessage({ phone, message }) {
  const waPhone = toWhatsAppPhone(phone);
  const encodedText = encodeURIComponent(message);
  const deepLink = waPhone
    ? `whatsapp://send?phone=${waPhone}&text=${encodedText}`
    : `whatsapp://send?text=${encodedText}`;

  try {
    const canOpenWhatsApp = await Linking.canOpenURL(deepLink);
    if (canOpenWhatsApp) {
      await Linking.openURL(deepLink);
      return { ok: true, channel: 'whatsapp' };
    }

    const webLink = waPhone
      ? `https://wa.me/${waPhone}?text=${encodedText}`
      : `https://wa.me/?text=${encodedText}`;
    const canOpenWeb = await Linking.canOpenURL(webLink);
    if (canOpenWeb) {
      await Linking.openURL(webLink);
      return { ok: true, channel: 'wa_web' };
    }
  } catch {
    // Fall through to system share sheet when WhatsApp is unavailable or blocked
  }

  try {
    await Share.share({ message });
    return {
      ok: true,
      channel: 'share_sheet',
      note: 'WhatsApp was not detected; opened the system Share sheet instead.',
    };
  } catch (err) {
    return {
      ok: false,
      channel: 'failed',
      message: err?.message || 'Unable to open WhatsApp or Share sheet.',
    };
  }
}
