import { Linking } from 'react-native';

/**
 * Builds an NPCI-compliant UPI payment deep-link URI.
 */
export function buildUpiUri({ upiId, payeeName, amount, note, transactionRef }) {
  if (!upiId || !String(upiId).trim()) {
    return null;
  }
  const params = new URLSearchParams({
    pa: String(upiId).trim(),
    pn: String(payeeName || 'Coaching Institute').trim(),
    cu: 'INR',
  });

  const numericAmount = Number(amount);
  if (numericAmount > 0) {
    params.set('am', numericAmount.toFixed(2));
  }
  if (note) {
    params.set('tn', String(note).slice(0, 80));
  }
  if (transactionRef) {
    params.set('tr', String(transactionRef).slice(0, 35));
  }

  return `upi://pay?${params.toString()}`;
}

/**
 * Attempts to launch the system UPI app chooser (GPay, PhonePe, Paytm, BHIM).
 * On Android devices with multiple UPI apps, the OS chooser appears automatically.
 * Returns { ok, reason, uri }.
 */
export async function openUpiPayment(options) {
  const uri = buildUpiUri(options);
  if (!uri) {
    return {
      ok: false,
      reason: 'missing_upi_id',
      message: 'Add your UPI ID in Settings to launch UPI payment apps.',
      uri: null,
    };
  }

  try {
    const supported = await Linking.canOpenURL(uri);
    if (!supported) {
      return {
        ok: false,
        reason: 'no_upi_app',
        message: 'No UPI app found on this device. Share the UPI QR code or UPI ID with the parent instead.',
        uri,
      };
    }
    await Linking.openURL(uri);
    return { ok: true, uri };
  } catch (error) {
    return {
      ok: false,
      reason: 'launch_failed',
      message: error?.message || 'Could not open UPI app.',
      uri,
    };
  }
}
