import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { Button } from "@/components/ui/button";
import {
  Smartphone,
  QrCode,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  buildUpiLink,
  buildUpiAppLink,
  isMobileDevice,
  formatINR,
  type UpiAppId,
} from "@/lib/upi";

interface UpiPaymentGatewayProps {
  /** Store UPI ID from store_settings */
  payeeUpiId: string;
  /** Payee name shown in the customer's UPI app */
  payeeName?: string | null;
  /** Exact bill amount (subtotal + shipping) */
  amount: number;
  /** Order id — used as the UPI transaction reference so payments can be matched */
  orderId: string;
  /** Short order reference shown to the customer, e.g. #A1B2C3D4 */
  orderRef: string;
  /** Optional static QR image uploaded by the store (shown as a backup) */
  staticQrUrl?: string | null;
  /** Called when the customer cancels / goes back */
  onCancel: () => void;
}

/**
 * UPI payment gateway.
 *
 * - On mobile: big "Pay ₹X with GPay / PhonePe / Paytm" buttons that open the
 *   customer's UPI app directly with the exact bill amount pre-filled.
 * - On desktop: a QR code generated from the same UPI link (amount included),
 *   plus a "Open UPI App" button.
 * - There is deliberately NO "I have paid" button: a customer's claim is
 *   not proof of payment. The store owner verifies every direct-UPI payment
 *   in the Owner Dashboard before the order is confirmed.
 */
export default function UpiPaymentGateway({
  payeeUpiId,
  payeeName,
  amount,
  orderId,
  orderRef,
  staticQrUrl,
  onCancel,
}: UpiPaymentGatewayProps) {
  const mobile = useMemo(() => isMobileDevice(), []);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [tappedApp, setTappedApp] = useState<UpiAppId | null>(null);

  const note = `Prestige Tissues order ${orderRef}`;
  const upiLink = useMemo(
    () =>
      buildUpiLink({
        payeeUpiId,
        payeeName,
        amount,
        note,
        txnRef: orderId,
      }),
    [payeeUpiId, payeeName, amount, note, orderId]
  );

  // Generate the QR code from the UPI link so the amount is baked in.
  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(upiLink, { width: 480, margin: 2, errorCorrectionLevel: "M" })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [upiLink]);

  // If the customer taps a pay button but is still on this page a few seconds
  // later, the app probably didn't open (app not installed, or the browser
  // blocked the deep link). Show a hint pointing at the QR / UPI ID below.
  useEffect(() => {
    if (!tappedApp) return;
    const timer = window.setTimeout(() => setTappedApp(null), 6000);
    return () => window.clearTimeout(timer);
  }, [tappedApp]);

  const copyUpiId = async () => {
    try {
      await navigator.clipboard.writeText(payeeUpiId);
      setCopied(true);
      toast.success("UPI ID copied");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy — please note the UPI ID shown below");
    }
  };

  const appButtonClass =
    "w-full min-h-[56px] rounded-2xl font-serif text-base sm:text-lg flex items-center justify-center gap-2 transition-colors";

  const appLink = (appId: UpiAppId) =>
    buildUpiAppLink(appId, { payeeUpiId, payeeName, amount, note, txnRef: orderId });

  return (
    <div className="space-y-5">
      {/* Amount banner */}
      <div className="rounded-2xl bg-[#2D5A4A] text-white px-5 py-4 text-center">
        <p className="text-xs uppercase tracking-wider text-white/80">Amount to pay</p>
        <p className="font-serif font-bold text-3xl sm:text-4xl mt-1">{formatINR(amount)}</p>
        <p className="text-sm text-white/80 mt-1">
          Order {orderRef} · {payeeName || "Prestige Tissues by Laxmi Eco Ware"}
        </p>
      </div>

      {/* Pay buttons — open the customer's UPI app directly.
          Real anchor links: the browser hands the upi:// scheme to the OS,
          which is far more reliable than assigning window.location.href. */}
      <div className="space-y-3">
        <p className="text-sm font-medium text-[#3A3A3A] flex items-center gap-2">
          <Smartphone size={18} strokeWidth={2} className="text-[#2D5A4A]" />
          {mobile ? "Tap to pay — your UPI app will open" : "Pay with your UPI app"}
        </p>

        <a
          href={appLink("gpay")}
          onClick={() => setTappedApp("gpay")}
          className={`${appButtonClass} bg-[#3A3A3A] hover:bg-[#5A5A5A] text-white px-4`}
        >
          <Smartphone size={20} strokeWidth={2} />
          Pay {formatINR(amount)} with Google Pay
        </a>

        <div className="grid grid-cols-2 gap-3">
          <a
            href={appLink("phonepe")}
            onClick={() => setTappedApp("phonepe")}
            className="min-h-[52px] rounded-2xl border-2 border-[#E8DCC4] hover:border-[#2D5A4A]/60 text-[#3A3A3A] font-serif flex items-center justify-center gap-2 px-3 transition-colors"
          >
            <ExternalLink size={18} strokeWidth={2} />
            PhonePe
          </a>
          <a
            href={appLink("paytm")}
            onClick={() => setTappedApp("paytm")}
            className="min-h-[52px] rounded-2xl border-2 border-[#E8DCC4] hover:border-[#2D5A4A]/60 text-[#3A3A3A] font-serif flex items-center justify-center gap-2 px-3 transition-colors"
          >
            <ExternalLink size={18} strokeWidth={2} />
            Paytm
          </a>
        </div>

        <a
          href={appLink("any")}
          onClick={() => setTappedApp("any")}
          className="w-full min-h-[44px] flex items-center justify-center text-[#2D5A4A] hover:text-[#234a3d] hover:bg-[#2D5A4A]/5 font-medium rounded-xl transition-colors"
        >
          Use any other UPI app (BHIM, etc.)
        </a>

        {tappedApp && (
          <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-start gap-2">
            <AlertCircle size={18} strokeWidth={2} className="shrink-0 mt-0.5" />
            <span>
              Still here? Your UPI app may not have opened. Try another button above, or scan the
              QR code below / pay to the UPI ID shown — {formatINR(amount)} to {payeeUpiId}.
            </span>
          </p>
        )}

        {!mobile && (
          <p className="text-xs text-[#6B7280] text-center px-2">
            On a computer the buttons above may not open an app. Scan the QR code below with your
            phone instead — the amount {formatINR(amount)} is already filled in.
          </p>
        )}
      </div>

      {/* QR code with amount baked in */}
      <div className="rounded-2xl border border-[#E8DCC4]/70 bg-[#FAF9F5] p-4 text-center space-y-3">
        <p className="text-sm font-medium text-[#3A3A3A] flex items-center justify-center gap-2">
          <QrCode size={18} strokeWidth={2} className="text-[#2D5A4A]" />
          Or scan this QR to pay {formatINR(amount)}
        </p>
        {qrDataUrl ? (
          <img
            src={qrDataUrl}
            alt={`UPI QR code to pay ${formatINR(amount)}`}
            className="mx-auto w-52 h-52 sm:w-60 sm:h-60 object-contain rounded-2xl bg-white border border-[#E8DCC4]/60 p-2"
          />
        ) : (
          <div className="mx-auto w-52 h-52 sm:w-60 sm:h-60 rounded-2xl bg-white border border-[#E8DCC4]/60 flex items-center justify-center">
            <Loader2 size={28} strokeWidth={2} className="animate-spin text-[#2D5A4A]" />
          </div>
        )}
        <p className="text-xs text-[#6B7280] px-2">
          Open any UPI app, scan this code, and confirm the payment of {formatINR(amount)}.
        </p>
      </div>

      {/* Store's static QR (backup, uploaded by the owner) */}
      {staticQrUrl && (
        <div className="rounded-2xl border border-[#E8DCC4]/70 bg-[#FAF9F5] p-4 text-center space-y-3">
          <p className="text-sm font-medium text-[#3A3A3A] flex items-center justify-center gap-2">
            <QrCode size={18} strokeWidth={2} className="text-[#2D5A4A]" />
            Store QR code
          </p>
          <img
            src={staticQrUrl}
            alt="Store UPI QR code"
            className="mx-auto w-52 h-52 sm:w-60 sm:h-60 object-contain rounded-2xl bg-white border border-[#E8DCC4]/60 p-2"
          />
          <p className="text-xs text-[#6B7280] px-2">
            Scan with any UPI app and pay {formatINR(amount)} to {payeeUpiId}.
          </p>
        </div>
      )}

      {/* UPI ID copy row */}
      <div className="rounded-2xl border border-[#E8DCC4]/70 bg-white px-4 py-3 flex items-center gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-xs text-[#6B7280] uppercase tracking-wider">Pay to UPI ID</p>
          <p className="font-semibold text-[#3A3A3A] truncate">{payeeUpiId}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={copyUpiId}
          className="min-h-[44px] px-3 border-[#E8DCC4] text-[#3A3A3A] shrink-0"
        >
          {copied ? <Check size={16} strokeWidth={2} className="text-[#2D5A4A]" /> : <Copy size={16} strokeWidth={2} />}
          <span className="ml-1.5">{copied ? "Copied" : "Copy"}</span>
        </Button>
      </div>

      {/* No self-confirmation: the owner verifies the payment in the dashboard */}
      <div className="space-y-3">
        <div className="rounded-2xl border border-[#E8DCC4]/70 bg-[#FAF9F5] px-4 py-3.5 space-y-1.5">
          <p className="text-sm font-medium text-[#3A3A3A] flex items-center gap-2">
            <ShieldCheck size={16} strokeWidth={2} className="text-[#2D5A4A] shrink-0" />
            After paying, the store confirms your order
          </p>
          <p className="text-xs text-[#6B7280] leading-relaxed">
            The store verifies your payment in its dashboard and confirms order {orderRef} —
            usually within a few minutes. You don't need to do anything else. If you paid but
            don't see confirmation, please contact the store with your UPI transaction ID from
            your UPI app's history.
          </p>
        </div>

        <Button
          type="button"
          variant="ghost"
          onClick={onCancel}
          className="w-full min-h-[44px] text-[#6B7280] hover:text-[#3A3A3A]"
        >
          Done — I'll check My Account later
        </Button>
      </div>
    </div>
  );
}
