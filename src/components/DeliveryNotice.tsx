import { Truck, CheckCircle2 } from "lucide-react";
import {
  FREE_DELIVERY_THRESHOLD,
  DELIVERY_CHARGE,
  amountForFreeDelivery,
  freeDeliveryProgress,
} from "@/lib/delivery";

interface DeliveryNoticeProps {
  /** Current cart/order subtotal. When provided, shows a progress bar + remaining amount. */
  subtotal?: number;
  /** Compact = single line, no progress bar. */
  compact?: boolean;
}

/**
 * Visible delivery-charge notice used across the store:
 * "Delivery ₹49 on orders below ₹499 · FREE delivery on orders ₹499+"
 * With a subtotal it also shows how close the customer is to free delivery.
 */
export default function DeliveryNotice({ subtotal, compact = false }: DeliveryNoticeProps) {
  const hasSubtotal = typeof subtotal === "number";
  const remaining = hasSubtotal ? amountForFreeDelivery(subtotal) : 0;
  const isFree = hasSubtotal && remaining === 0;

  if (compact) {
    return (
      <p className="flex items-center justify-center gap-1.5 text-xs sm:text-sm font-medium">
        <Truck size={16} strokeWidth={2} className="shrink-0" />
        <span>
          Delivery ₹{DELIVERY_CHARGE} below ₹{FREE_DELIVERY_THRESHOLD} · FREE delivery on orders ₹
          {FREE_DELIVERY_THRESHOLD}+
        </span>
      </p>
    );
  }

  return (
    <div className="rounded-2xl border border-[#2D5A4A]/25 bg-[#2D5A4A]/5 px-4 py-3.5 space-y-2.5">
      <p className="flex items-start gap-2 text-sm font-medium text-[#2D5A4A]">
        <Truck size={18} strokeWidth={2} className="shrink-0 mt-0.5" />
        <span>
          Delivery charge is <strong>₹{DELIVERY_CHARGE}</strong> on orders below ₹
          {FREE_DELIVERY_THRESHOLD} — and <strong>FREE</strong> on orders of ₹
          {FREE_DELIVERY_THRESHOLD} and above.
        </span>
      </p>

      {hasSubtotal && (
        <>
          <div
            className="h-2.5 rounded-full bg-[#E8DCC4]/70 overflow-hidden"
            role="progressbar"
            aria-valuenow={Math.round(freeDeliveryProgress(subtotal))}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progress towards free delivery"
          >
            <div
              className="h-full rounded-full bg-[#2D5A4A] transition-all duration-500"
              style={{ width: `${freeDeliveryProgress(subtotal)}%` }}
            />
          </div>
          {isFree ? (
            <p className="flex items-center gap-1.5 text-sm font-semibold text-[#2D5A4A]">
              <CheckCircle2 size={16} strokeWidth={2} />
              You've unlocked FREE delivery!
            </p>
          ) : (
            <p className="text-sm text-[#3A3A3A]">
              Add <strong>₹{remaining.toFixed(0)}</strong> more to get{" "}
              <strong>FREE delivery</strong> (save ₹{DELIVERY_CHARGE}).
            </p>
          )}
        </>
      )}
    </div>
  );
}
