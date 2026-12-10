import { z } from 'zod';

/**
 * Strips spaces, dashes, and +91/0 prefix to validate 10-digit Indian mobile numbers.
 */
export function normalizeIndianPhone(input) {
  const digits = String(input || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

const phoneSchema = z
  .string()
  .trim()
  .transform(normalizeIndianPhone)
  .refine((val) => /^[6-9]\d{9}$/.test(val), {
    message: 'Enter a valid 10-digit WhatsApp mobile number',
  });

const upiSchema = z
  .string()
  .trim()
  .refine(
    (val) => val === '' || /^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}$/.test(val),
    { message: 'Enter a valid UPI ID (e.g. name@okicici) or leave blank' }
  );

const dateStringSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date format');

export const onboardingSchema = z.object({
  tutorName: z.string().trim().min(2, 'Tutor name must be at least 2 characters'),
  instituteName: z.string().trim().min(2, 'Institute or coaching name is required'),
  upiId: upiSchema.optional().default(''),
  phone: phoneSchema.optional().or(z.literal('')),
});

export const batchSchema = z.object({
  name: z.string().trim().min(2, 'Batch name is required (e.g. Class 10 Maths — 5 PM)'),
  subject: z.string().trim().min(2, 'Subject is required'),
  timing: z.string().trim().min(2, 'Batch timing is required (e.g. Mon-Fri 5:00 PM)'),
  feeCycle: z.enum(['monthly', 'quarterly']),
  defaultFee: z.coerce
    .number({ invalid_type_error: 'Enter a valid fee amount' })
    .positive('Fee must be greater than ₹0')
    .max(200000, 'Fee amount looks too high'),
  dueDay: z.coerce
    .number({ invalid_type_error: 'Enter a day between 1 and 28' })
    .int()
    .min(1, 'Due day must be between 1 and 28')
    .max(28, 'Due day must be between 1 and 28'),
});

export const studentSchema = z.object({
  name: z.string().trim().min(2, 'Student name is required'),
  parentPhone: phoneSchema,
  batchId: z.string().trim().min(1, 'Please select a batch'),
  joiningDate: dateStringSchema,
  monthlyFee: z.coerce
    .number({ invalid_type_error: 'Enter a valid monthly fee' })
    .positive('Monthly fee must be greater than ₹0')
    .max(200000, 'Fee amount looks too high'),
});

export const testSchema = z.object({
  title: z.string().trim().min(2, 'Test title is required'),
  subject: z.string().trim().min(2, 'Subject is required'),
  batchId: z.string().trim().min(1, 'Please select a batch'),
  date: dateStringSchema,
  questionCount: z.coerce
    .number({ invalid_type_error: 'Enter number of questions' })
    .int()
    .min(1, 'At least 1 question')
    .max(300, 'Max 300 questions'),
  totalMarks: z.coerce
    .number({ invalid_type_error: 'Enter total marks' })
    .positive('Total marks must be > 0')
    .max(1000, 'Max 1000 marks'),
  answerKey: z.string().trim().optional().default(''),
});

export function validateScoreValue(rawValue, totalMarks) {
  const num = Number(rawValue);
  if (rawValue === '' || rawValue === null || rawValue === undefined || Number.isNaN(num)) {
    return { valid: false, error: 'Enter a number' };
  }
  if (num < 0) {
    return { valid: false, error: 'Score cannot be negative' };
  }
  if (num > totalMarks) {
    return { valid: false, error: `Cannot exceed ${totalMarks}` };
  }
  return { valid: true, value: num };
}
