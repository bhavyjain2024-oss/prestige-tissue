/**
 * UPI deep-link helpers.
 *
 * A UPI payment link looks like:
 *   upi://pay?pa=<payee-upi-id>&pn=<payee-name>&am=<amount>&cu=INR&tn=<note>&tr=<txn-ref>
 *
 * Tapping it on a phone opens the customer's UPI app (GPay / PhonePe / Paytm /
 * BHIM ...) with the payee and the exact bill amount already filled in.
 * The same string, rendered as a QR code, works when scanned from another device.
 *
 * The link is built strictly to the NPCI spec because UPI apps differ in how
 * forgiving they are:
 * - spaces are percent-encoded (%20), not "+" — some apps decode "+" literally
 *   and then reject the payee name;
 * - the transaction reference (`tr`) is alphanumeric only (max 35 chars) —
 *   PhonePe rejects refs containing hyphens or other symbols;
 * - the payee VPA (`pa`) is sent as-is, matching NPCI's own examples.
 */

export interface UpiPaymentParams {
  /** Store UPI ID, e.g. 9448981880@idfcbank */
  payeeUpiId: string;
  /** Name shown in the customer's UPI app */
  payeeName?: string | null;
  /** Bill amount in rupees (subtotal + shipping) */
  amount: number;
  /** Short note shown in the UPI app, e.g. "Prestige Tissues order #A1B2C3D4" */
  note?: string;
  /** Transaction reference — we use the order id so payments can be matched */
  txnRef?: string;
}

/** Build the canonical `upi://pay?...` deep link for a bill. */
export function buildUpiLink({ payeeUpiId, payeeName, amount, note, txnRef }: UpiPaymentParams): string {
  const parts: string[] = [];
  parts.push(`pa=${payeeUpiId.trim()}`);
  const pn = payeeName?.trim();
  if (pn) parts.push(`pn=${encodeURIComponent(pn.slice(0, 50))}`);
  parts.push(`am=${amount.toFixed(2)}`);
  parts.push("cu=INR");
  const tn = note?.trim();
  if (tn) parts.push(`tn=${encodeURIComponent(tn.slice(0, 80))}`);
  const tr = txnRef?.replace(/[^A-Za-z0-9]/g, "").slice(0, 35);
  if (tr) parts.push(`tr=${tr}`);
  return `upi://pay?${parts.join("&")}`;
}

/**
 * App-specific deep links. On Android these open that exact app; on iOS they
 * fall back to the generic handler. `tez://` is Google Pay's scheme,
 * `phonepe://` PhonePe's, `paytmmp://` Paytm's.
 */
export const UPI_APPS = [
  { id: "gpay", label: "Google Pay", scheme: "tez://upi/pay" },
  { id: "phonepe", label: "PhonePe", scheme: "phonepe://pay" },
  { id: "paytm", label: "Paytm", scheme: "paytmmp://pay" },
  { id: "any", label: "Any UPI App", scheme: "upi://pay" },
] as const;

export type UpiAppId = (typeof UPI_APPS)[number]["id"];

/** Build the deep link for a specific UPI app. */
export function buildUpiAppLink(appId: UpiAppId, params: UpiPaymentParams): string {
  const app = UPI_APPS.find((a) => a.id === appId) ?? UPI_APPS[UPI_APPS.length - 1];
  const generic = buildUpiLink(params);
  const query = generic.slice("upi://pay?".length);
  return `${app.scheme}?${query}`;
}

/** True on phones/tablets where UPI apps can be opened directly. */
export function isMobileDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

/** Short human-readable order reference, e.g. #A1B2C3D4 */
export function shortOrderRef(orderId: string): string {
  return `#${orderId.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}

/** Format rupees the Indian way: ₹1,250 */
export function formatINR(amount: number): string {
  return `₹${Number(amount).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}
