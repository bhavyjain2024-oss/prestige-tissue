import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Smartphone,
  QrCode,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  Loader2,
  BadgeCheck,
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
  /** Called when the customer confirms they have paid (with optional UPI ref) */
  onPaid: (upiRef: string | null) => void;
  /** Called when the customer cancels / goes back */
  onCancel: () => void;
  /** True while the parent is saving the payment confirmation */
  confirming?: boolean;
}

/**
 * UPI payment gateway.
 *
 * - On mobile: big "Pay ₹X with GPay / PhonePe / Paytm" buttons that open the
 *   customer's UPI app directly with the exact bill amount pre-filled.
 * - On desktop: a QR code generated from the same UPI link (amount included),
 *   plus a "Open UPI App" button.
 * - After paying, the customer taps "I have paid" and can paste their UPI
 *   reference number so the store can match the payment to the order.
 */
export default function UpiPaymentGateway({
  payeeUpiId,
  payeeName,
  amount,
  orderId,
  orderRef,
  onPaid,
  onCancel,
  confirming = false,
}: UpiPaymentGatewayProps) {
  const mobile = useMemo(() => isMobileDevice(), []);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [upiRef, setUpiRef] = useState("");
  const [showRefField, setShowRefField] = useState(false);
  const [openingApp, setOpeningApp] = useState<UpiAppId | null>(null);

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

  const openApp = (appId: UpiAppId) => {
    setOpeningApp(appId);
    const link = buildUpiAppLink(appId, {
      payeeUpiId,
      payeeName,
      amount,
      note,
      txnRef: orderId,
    });
    // Navigate the current tab to the UPI app. On mobile this switches apps;
    // when the customer returns, this page is still here with the order intact.
    window.location.href = link;
    window.setTimeout(() => setOpeningApp(null), 2500);
  };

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
    "w-full min-h-[56px] rounded-2xl font-serif text-base sm:text-lg flex items-center justify-center gap-2 transition-colors disabled:opacity-60";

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

      {/* Pay buttons — open the customer's UPI app directly */}
      <div className="space-y-3">
        <p className="text-sm font-medium text-[#3A3A3A] flex items-center gap-2">
          <Smartphone size={18} strokeWidth={2} className="text-[#2D5A4A]" />
          {mobile ? "Tap to pay — your UPI app will open" : "Pay with your UPI app"}
        </p>

        <Button
          type="button"
          onClick={() => openApp("gpay")}
          disabled={openingApp !== null}
          className={`${appButtonClass} bg-[#3A3A3A] hover:bg-[#5A5A5A] text-white`}
        >
          {openingApp === "gpay" ? (
            <Loader2 size={20} strokeWidth={2} className="animate-spin" />
          ) : (
            <Smartphone size={20} strokeWidth={2} />
          )}
          Pay {formatINR(amount)} with Google Pay
        </Button>

        <div className="grid grid-cols-2 gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => openApp("phonepe")}
            disabled={openingApp !== null}
            className="min-h-[52px] rounded-2xl border-2 border-[#E8DCC4] hover:border-[#2D5A4A]/60 text-[#3A3A3A] font-serif"
          >
            {openingApp === "phonepe" ? (
              <Loader2 size={18} strokeWidth={2} className="animate-spin" />
            ) : (
              <ExternalLink size={18} strokeWidth={2} />
            )}
            PhonePe
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => openApp("paytm")}
            disabled={openingApp !== null}
            className="min-h-[52px] rounded-2xl border-2 border-[#E8DCC4] hover:border-[#2D5A4A]/60 text-[#3A3A3A] font-serif"
          >
            {openingApp === "paytm" ? (
              <Loader2 size={18} strokeWidth={2} className="animate-spin" />
            ) : (
              <ExternalLink size={18} strokeWidth={2} />
            )}
            Paytm
          </Button>
        </div>

        <Button
          type="button"
          variant="ghost"
          onClick={() => openApp("any")}
          disabled={openingApp !== null}
          className="w-full min-h-[44px] text-[#2D5A4A] hover:text-[#234a3d] hover:bg-[#2D5A4A]/5 font-medium"
        >
          Use any other UPI app (BHIM, etc.)
        </Button>

        {!mobile && (
          <p className="text-xs text-[#6B7280] text-center px-2">
            On a computer the button above may not open an app. Scan the QR code below with your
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

      {/* Confirmation */}
      <div className="space-y-3">
        {showRefField ? (
          <div className="space-y-2">
            <Label htmlFor="upiRef" className="font-medium text-[#3A3A3A]">
              UPI Reference Number <span className="text-[#6B7280] font-normal">(optional)</span>
            </Label>
            <Input
              id="upiRef"
              inputMode="text"
              autoComplete="off"
              placeholder="e.g. 123456789012"
              value={upiRef}
              onChange={(e) => setUpiRef(e.target.value)}
              className="h-12 rounded-xl border-[#E8DCC4]/50 focus:border-[#2D5A4A]"
            />
            <p className="text-xs text-[#6B7280]">
              You'll find this in your UPI app's payment history. It helps us match your payment to
              order {orderRef} instantly.
            </p>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowRefField(true)}
            className="text-sm text-[#2D5A4A] font-medium underline underline-offset-2"
          >
            I have a UPI reference number to add
          </button>
        )}

        <Button
          type="button"
          onClick={() => onPaid(upiRef.trim() || null)}
          disabled={confirming}
          className="w-full min-h-[56px] rounded-2xl bg-[#2D5A4A] hover:bg-[#234a3d] text-white font-serif text-lg disabled:opacity-60"
        >
          {confirming ? (
            <Loader2 size={20} strokeWidth={2} className="animate-spin mr-2" />
          ) : (
            <BadgeCheck size={20} strokeWidth={2} className="mr-2" />
          )}
          {confirming ? "Confirming..." : `I have paid ${formatINR(amount)}`}
        </Button>

        <p className="text-xs text-[#6B7280] text-center flex items-center justify-center gap-1.5 px-2">
          <ShieldCheck size={14} strokeWidth={2} className="text-[#2D5A4A] shrink-0" />
          Payment goes directly to the store's bank account via UPI. Your order is confirmed once
          you tap the button above.
        </p>

        <Button
          type="button"
          variant="ghost"
          onClick={onCancel}
          disabled={confirming}
          className="w-full min-h-[44px] text-[#6B7280] hover:text-[#3A3A3A]"
        >
          Cancel — I'll pay later
        </Button>
      </div>
    </div>
  );
}
