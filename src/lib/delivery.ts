/**
 * Store delivery charge rules — single source of truth.
 *
 * Orders below ₹499 pay a ₹49 delivery charge.
 * Orders of ₹499 and above get FREE delivery.
 */
export const FREE_DELIVERY_THRESHOLD = 499;
export const DELIVERY_CHARGE = 49;

/** Delivery charge for a given subtotal (₹0 when free delivery applies). */
export function getDeliveryCharge(subtotal: number): number {
  return subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_CHARGE;
}

/** How much more the customer needs to add to unlock free delivery (0 if already free). */
export function amountForFreeDelivery(subtotal: number): number {
  return Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
}

/** Progress (0–100%) towards free delivery, for progress bars. */
export function freeDeliveryProgress(subtotal: number): number {
  if (subtotal <= 0) return 0;
  return Math.min(100, (subtotal / FREE_DELIVERY_THRESHOLD) * 100);
}
