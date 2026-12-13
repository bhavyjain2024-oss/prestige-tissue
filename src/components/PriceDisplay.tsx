interface PriceDisplayProps {
  /** Selling price (what the customer pays) */
  price: number;
  /** MRP from the price list — shown struck through when higher than the selling price */
  mrp?: number | null;
  /** "card" = compact stack for product cards, "detail" = larger stack for the product page */
  variant?: "card" | "detail";
}

/**
 * Shows the price exactly like the price list:
 *   MRP ₹70  (struck through)
 *   ─────────  (small divider line)
 *   ₹8   89% OFF   ·   You save ₹62
 * Products without an MRP (e.g. HRT / M-Fold) simply show the selling price.
 */
export default function PriceDisplay({ price, mrp, variant = "card" }: PriceDisplayProps) {
  const hasDiscount = mrp != null && mrp > price;
  const discountPct = hasDiscount ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const savings = hasDiscount ? mrp - price : 0;

  if (!hasDiscount) {
    return (
      <span
        className={
          variant === "detail"
            ? "font-serif font-bold text-[#3A3A3A] text-3xl"
            : "font-serif font-bold text-[#3A3A3A] text-lg"
        }
      >
        ₹{price.toFixed(0)}
      </span>
    );
  }

  if (variant === "detail") {
    return (
      <div className="flex flex-col gap-1">
        <span className="text-base text-[#6B7280]">
          MRP <span className="line-through">₹{mrp!.toFixed(0)}</span>
        </span>
        <span className="block h-px w-24 bg-[#E8DCC4]" />
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-serif font-bold text-[#3A3A3A] text-3xl">
            ₹{price.toFixed(0)}
          </span>
          <span className="rounded-full bg-[#2D5A4A] px-2.5 py-1 text-xs font-bold text-white">
            {discountPct}% OFF
          </span>
          <span className="text-sm font-medium text-[#2D5A4A]">
            You save ₹{savings.toFixed(0)}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-[#6B7280]">
        MRP <span className="line-through">₹{mrp!.toFixed(0)}</span>
      </span>
      <span className="block h-px w-16 bg-[#E8DCC4]" />
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="font-serif font-bold text-[#3A3A3A] text-lg">
          ₹{price.toFixed(0)}
        </span>
        <span className="rounded-full bg-[#2D5A4A] px-2 py-0.5 text-[10px] font-bold text-white">
          {discountPct}% OFF
        </span>
        <span className="text-[11px] font-medium text-[#2D5A4A]">
          Save ₹{savings.toFixed(0)}
        </span>
      </div>
    </div>
  );
}
