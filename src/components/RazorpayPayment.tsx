import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, ShieldCheck, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { formatINR } from "@/lib/upi";

declare global {
  interface Window {
    Razorpay?: any;
  }
}

interface RazorpayPaymentProps {
  /** Store order id (UUID) */
  orderId: string;
  /** Short order reference shown to the customer, e.g. #A1B2C3D4 */
  orderRef: string;
  /** Exact bill amount in rupees */
  amount: number;
  /** Customer details pre-filled in the Razorpay sheet */
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  /** Called after the server has verified the payment signature */
  onVerified: () => void;
  /** Called when the customer closes the payment sheet without paying */
  onCancel: () => void;
}

const RAZORPAY_SCRIPT_SRC = "https://checkout.razorpay.com/v1/checkout.js";

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = RAZORPAY_SCRIPT_SRC;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

/**
 * Razorpay payment (UPI / cards / netbanking).
 *
 * The customer never "confirms" payment themselves: Razorpay's secure
 * checkout collects the money, then the browser sends Razorpay's response
 * to our server function, which verifies the HMAC signature before the
 * order is marked paid/confirmed. A webhook provides a second, automatic
 * confirmation path. There is deliberately no "I have paid" button.
 */
export default function RazorpayPayment({
  orderId,
  orderRef,
  amount,
  customerName,
  customerEmail,
  customerPhone,
  onVerified,
  onCancel,
}: RazorpayPaymentProps) {
  const [scriptReady, setScriptReady] = useState(false);
  const [scriptFailed, setScriptFailed] = useState(false);
  const [paying, setPaying] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const settledRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    loadRazorpayScript().then((ok) => {
      if (cancelled) return;
      if (ok) setScriptReady(true);
      else setScriptFailed(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handlePay = async () => {
    if (!scriptReady || !window.Razorpay) return;
    setPaying(true);
    settledRef.current = false;

    // 1) Ask the server to create a Razorpay order for this bill. The amount
    //    is taken from the stored order, so it cannot be tampered with.
    const { data, error } = await supabase.functions.invoke("razorpay-create-order", {
      body: { orderId },
    });
    if (error || !data?.razorpayOrderId || !data?.keyId) {
      console.error("Razorpay order creation failed:", error, data);
      toast.error("Could not start payment. Please try again in a moment.");
      setPaying(false);
      return;
    }

    const rzp = new window.Razorpay({
      key: data.keyId,
      amount: data.amountPaise,
      currency: data.currency || "INR",
      name: "Prestige Tissues by Laxmi Eco Ware",
      description: `Order ${orderRef}`,
      order_id: data.razorpayOrderId,
      prefill: {
        name: customerName || "",
        email: customerEmail || "",
        contact: customerPhone || "",
      },
      theme: { color: "#2D5A4A" },
      modal: {
        ondismiss: () => {
          if (!settledRef.current) {
            setPaying(false);
            onCancel();
          }
        },
      },
      handler: async (response: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) => {
        settledRef.current = true;
        setVerifying(true);
        // 2) Server verifies the signature — only then is the order paid.
        const { data: verifyData, error: verifyError } = await supabase.functions.invoke(
          "razorpay-verify",
          {
            body: {
              orderId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            },
          }
        );
        setVerifying(false);
        setPaying(false);
        if (verifyError || !verifyData?.verified) {
          console.error("Razorpay verification failed:", verifyError, verifyData);
          toast.error(
            "Payment received but verification is pending. If money was deducted, it will be confirmed shortly — please check My Account → Orders."
          );
          return;
        }
        onVerified();
      },
    });

    rzp.on("payment.failed", (resp: any) => {
      console.error("Razorpay payment failed:", resp?.error);
      if (!settledRef.current) {
        settledRef.current = true;
        setPaying(false);
        toast.error("Payment failed. No money was deducted — please try again.");
      }
    });

    rzp.open();
  };

  const busy = paying || verifying;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#2D5A4A] text-white px-5 py-4 text-center">
        <p className="text-xs uppercase tracking-wider text-white/80">Amount to pay</p>
        <p className="font-serif font-bold text-3xl sm:text-4xl mt-1">{formatINR(amount)}</p>
        <p className="text-sm text-white/80 mt-1">Order {orderRef}</p>
      </div>

      {scriptFailed ? (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-center">
          Payment could not be loaded. Please check your internet connection and refresh the page.
        </p>
      ) : (
        <Button
          type="button"
          onClick={handlePay}
          disabled={!scriptReady || busy}
          className="w-full min-h-[56px] rounded-2xl bg-[#2D5A4A] hover:bg-[#234a3d] text-white font-serif text-lg disabled:opacity-60"
        >
          {verifying ? (
            <>
              <Loader2 size={20} strokeWidth={2} className="animate-spin mr-2" />
              Verifying payment...
            </>
          ) : paying ? (
            <>
              <Loader2 size={20} strokeWidth={2} className="animate-spin mr-2" />
              Opening payment...
            </>
          ) : !scriptReady ? (
            <>
              <Loader2 size={20} strokeWidth={2} className="animate-spin mr-2" />
              Loading payment...
            </>
          ) : (
            <>
              <Smartphone size={20} strokeWidth={2} className="mr-2" />
              Pay {formatINR(amount)} securely
            </>
          )}
        </Button>
      )}

      <p className="text-xs text-[#6B7280] text-center flex items-center justify-center gap-1.5 px-2">
        <ShieldCheck size={14} strokeWidth={2} className="text-[#2D5A4A] shrink-0" />
        Pay by UPI (GPay / PhonePe / Paytm), debit/credit card or netbanking. Your order is
        confirmed automatically as soon as the payment is verified — no need to tell us anything.
      </p>

      <Button
        type="button"
        variant="ghost"
        onClick={onCancel}
        disabled={busy}
        className="w-full min-h-[44px] text-[#6B7280] hover:text-[#3A3A3A]"
      >
        Cancel — I'll pay later
      </Button>
    </div>
  );
}
