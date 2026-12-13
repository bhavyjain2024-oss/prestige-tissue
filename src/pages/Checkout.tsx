import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "@/context/CartContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ChevronLeft, ShieldCheck, Truck, CheckCircle2, Banknote, Smartphone, AlertCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import ProductImage from "@/components/ProductImage";
import UpiPaymentGateway from "@/components/UpiPaymentGateway";
import RazorpayPayment from "@/components/RazorpayPayment";
import DeliveryNotice from "@/components/DeliveryNotice";
import { getDeliveryCharge, DELIVERY_CHARGE, FREE_DELIVERY_THRESHOLD } from "@/lib/delivery";
import { formatINR, shortOrderRef } from "@/lib/upi";
import { toast } from "sonner";

const DEFAULT_PAYEE_NAME = "Prestige Tissues by Laxmi Eco Ware";
const PENDING_ORDER_KEY = "pendingUpiOrder";

const Checkout = () => {
  const navigate = useNavigate();
  const { items, total, clearCart } = useCart();
  const [formData, setFormData] = useFormState();
  const [submitting, setSubmitting] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "upi" | "razorpay">("cash");
  const [upiId, setUpiId] = useState<string | null>(null);
  const [payeeName, setPayeeName] = useState<string>(DEFAULT_PAYEE_NAME);
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  // Online payment flow: once the order is created we show the payment step.
  // The cart is cleared at that point, so we snapshot the order's items and
  // totals here — the payment step must keep showing the full bill (products,
  // subtotal, delivery charge and grand total) even with an empty cart.
  const [pendingOrder, setPendingOrder] = useState<{
    id: string;
    ref: string;
    items: typeof items;
    subtotal: number;
    shipping: number;
    total: number;
  } | null>(() => {
    // Restore after a page reload (mobile browsers often reload the page
    // when returning from the UPI app) so the payment step keeps the bill.
    try {
      const saved = sessionStorage.getItem(PENDING_ORDER_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  // Which online method the pending order uses: "razorpay" (auto-verified) or
  // "upi" (direct UPI, owner-verified in the dashboard).
  const [pendingMethod, setPendingMethod] = useState<"razorpay" | "upi">("razorpay");

  useEffect(() => {
    supabase
      .from("store_settings")
      .select("upi_id, payee_name")
      .eq("id", 1)
      .single()
      .then(({ data }) => {
        if (data) {
          setUpiId(data.upi_id || null);
          if (data.payee_name) setPayeeName(data.payee_name);
        }
        setSettingsLoaded(true);
      });
  }, []);

  const shippingTotal = getDeliveryCharge(total);
  const grandTotal = total + shippingTotal;

  // What the order summary shows: live cart before ordering, the frozen
  // snapshot while paying (cart is already cleared by then).
  const summaryItems = pendingOrder ? pendingOrder.items : items;
  const summarySubtotal = pendingOrder ? pendingOrder.subtotal : total;
  const summaryShipping = pendingOrder ? pendingOrder.shipping : shippingTotal;
  const summaryTotal = pendingOrder ? pendingOrder.total : grandTotal;

  // Empty cart → back to cart (unless we're mid-payment for a created order)
  useEffect(() => {
    if (items.length === 0 && !pendingOrder) {
      navigate("/cart");
    }
  }, [items.length, pendingOrder, navigate]);

  const createOrder = async (status: string, paymentStatus: string) => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const userId = session?.user?.id || null;

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        user_id: userId,
        email: formData.email,
        first_name: formData.name,
        last_name: "",
        phone: formData.phone,
        address: formData.address,
        city: formData.city,
        state: formData.state,
        zip_code: formData.zipCode,
        subtotal: total,
        tax: 0,
        shipping: shippingTotal,
        total: grandTotal,
        status,
        payment_method: paymentMethod,
        payment_status: paymentStatus,
      })
      .select()
      .single();

    if (orderError) throw orderError;

    const orderItems = items.map((item) => ({
      order_id: order.id,
      product_id: item.id,
      product_name: item.name,
      product_image_url: item.image_url,
      quantity: item.quantity,
      unit_price: item.price,
      total_price: item.price * item.quantity,
    }));

    const { error: itemsError } = await supabase.from("order_items").insert(orderItems);
    if (itemsError) throw itemsError;

    return order;
  };

  const goAfterOrder = async () => {
    try {
      sessionStorage.removeItem(PENDING_ORDER_KEY);
    } catch {
      // ignore
    }
    const {
      data: { session },
    } = await supabase.auth.getSession();
    navigate(session ? "/account" : "/");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      if (paymentMethod === "upi" || paymentMethod === "razorpay") {
        if (paymentMethod === "upi" && !upiId) {
          toast.error("UPI is not set up yet. Please choose Cash on Delivery.");
          setSubmitting(false);
          return;
        }
        // Create the order first (payment pending), then show the payment
        // step. Razorpay orders are confirmed automatically once the server
        // verifies the payment signature; direct-UPI orders are confirmed by
        // the owner after checking the bank/UPI app. The customer never
        // confirms payment themselves.
        const order = await createOrder("pending", "pending");
        // Snapshot BEFORE clearing the cart so the payment step keeps
        // showing the products and the correct totals.
        const snapshot = {
          id: order.id,
          ref: shortOrderRef(order.id),
          items: items.map((item) => ({ ...item })),
          subtotal: total,
          shipping: shippingTotal,
          total: grandTotal,
        };
        clearCart();
        setPendingOrder(snapshot);
        setPendingMethod(paymentMethod === "upi" ? "upi" : "razorpay");
        try {
          sessionStorage.setItem(
            PENDING_ORDER_KEY,
            JSON.stringify({ ...snapshot, method: paymentMethod === "upi" ? "upi" : "razorpay" })
          );
        } catch {
          // Storage unavailable — in-memory snapshot still works this session.
        }
        toast.success(`Order ${shortOrderRef(order.id)} created`, {
          description: `Pay ${formatINR(grandTotal)} now to complete your order.`,
        });
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      // Cash on Delivery — unchanged flow
      const codOrder = await createOrder("confirmed", "pending");
      // Email/WhatsApp the customer their order summary right away.
      supabase.functions
        .invoke("send-order-confirmation", { body: { orderId: codOrder.id } })
        .catch((notifyErr) => console.error("Confirmation send failed:", notifyErr));
      clearCart();
      toast.success("Order placed!", {
        description: `Thank you for your order, ${formData.name}! Please keep ${formatINR(grandTotal)} ready for cash on delivery.`,
      });
      await goAfterOrder();
    } catch (err) {
      console.error("Checkout error:", err);
      toast.error("Checkout failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  // Razorpay: called only after the server has verified the payment
  // signature (see RazorpayPayment) — the order is already marked paid.
  const handleRazorpayVerified = async () => {
    if (!pendingOrder) return;
    toast.success("Payment successful!", {
      description: `Thank you, ${formData.name}! Order ${pendingOrder.ref} is confirmed.`,
    });
    await goAfterOrder();
  };

  const handlePaymentCancel = async () => {
    toast.info("Payment pending", {
      description: pendingOrder
        ? `Order ${pendingOrder.ref} is saved. You can pay anytime from My Account → Orders.`
        : "You can pay later from My Account → Orders.",
    });
    await goAfterOrder();
  };

  const inputClass = "h-12 rounded-xl border-[#E8DCC4]/50 focus:border-[#2D5A4A]";
  const upiReady = Boolean(upiId);

  return (
    <div className="min-h-screen bg-[#FAF9F5]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-6 sm:mb-8">
          <Button
            variant="ghost"
            size="sm"
            className="text-[#6B7280] hover:text-[#3A3A3A] flex items-center gap-1 min-h-[44px] -ml-2 px-2"
            onClick={() => navigate(pendingOrder ? "/" : "/cart")}
          >
            <ChevronLeft size={18} strokeWidth={2} />
            {pendingOrder ? "Back to Home" : "Back to Cart"}
          </Button>
          <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#3A3A3A]">
            {pendingOrder ? "Complete Payment" : "Checkout"}
          </h2>
        </div>

        {/* Phone: summary first, then the form · PC: form left, summary right */}
        <div className="grid lg:grid-cols-2 gap-6 lg:gap-8 items-start">
          {/* Order summary — shown first on phone/tablet */}
          <div className="space-y-4 sm:space-y-6 lg:order-2 lg:sticky lg:top-24">
            <Card>
              <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-3">
                <CardTitle className="font-serif font-bold text-[#3A3A3A]">Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 px-4 sm:px-6 pb-4 sm:pb-6">
                {summaryItems.map((item) => (
                  <div key={item.id} className="flex items-center gap-3 sm:gap-4 pb-4 border-b border-[#E8DCC4]/30 last:border-0 last:pb-0">
                    <ProductImage
                      src={item.image_url}
                      alt={item.name}
                      className="w-14 sm:w-20 shrink-0 rounded-lg"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-[#3A3A3A] leading-snug line-clamp-2">{item.name}</h4>
                      <p className="text-sm text-[#6B7280]">₹{item.price.toFixed(0)} × {item.quantity}</p>
                    </div>
                    <span className="font-medium text-[#3A3A3A] shrink-0">₹{(item.price * item.quantity).toFixed(0)}</span>
                  </div>
                ))}
                <div className="flex justify-between text-sm text-[#6B7280]">
                  <span>Subtotal</span>
                  <span>₹{summarySubtotal.toFixed(0)}</span>
                </div>
                <div className="flex justify-between text-sm text-[#6B7280]">
                  <span>Delivery Charge</span>
                  <span>
                    {summaryShipping === 0 ? (
                      <span className="text-[#2D5A4A] font-semibold">FREE</span>
                    ) : (
                      `₹${summaryShipping.toFixed(0)}`
                    )}
                  </span>
                </div>
                <DeliveryNotice subtotal={summarySubtotal} />
                <div className="h-px bg-[#E8DCC4]/30 my-2" />
                <div className="flex justify-between text-lg font-serif font-bold text-[#3A3A3A]">
                  <span>Total</span>
                  <span>₹{summaryTotal.toFixed(0)}</span>
                </div>
                {pendingOrder && (
                  <p className="text-sm text-[#2D5A4A] font-medium">
                    Order {pendingOrder.ref} · awaiting payment
                  </p>
                )}
              </CardContent>
            </Card>

            <div className="grid grid-cols-3 lg:grid-cols-1 gap-2 sm:gap-3">
              {[
                { icon: <ShieldCheck size={20} strokeWidth={2} className="text-[#2D5A4A]" />, text: "Secure SSL encryption" },
                { icon: <Truck size={20} strokeWidth={2} className="text-[#2D5A4A]" />, text: "Fast & reliable delivery" },
                { icon: <CheckCircle2 size={20} strokeWidth={2} className="text-[#2D5A4A]" />, text: "Order confirmation email" },
              ].map((item, idx) => (
                <div
                  key={idx}
                  className="flex flex-col lg:flex-row items-center gap-1.5 lg:gap-3 p-3 rounded-xl bg-white border border-[#E8DCC4]/50 text-center lg:text-left"
                >
                  {item.icon}
                  <span className="text-xs sm:text-sm text-[#6B7280]">{item.text}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Payment step (online) OR shipping form */}
          {pendingOrder && (pendingMethod === "razorpay" || upiId) ? (
            <div className="space-y-6 lg:order-1">
              <Card>
                <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-3">
                  <CardTitle className="font-serif font-bold text-[#3A3A3A]">
                    {pendingMethod === "razorpay" ? "Pay Online" : "Pay with UPI"}
                  </CardTitle>
                  <CardDescription className="text-[#6B7280]">
                    {pendingMethod === "razorpay"
                      ? `Pay ${formatINR(pendingOrder.total)} by UPI, card or netbanking for order ${pendingOrder.ref}. Your order confirms automatically once payment is verified.`
                      : `Tap below to open GPay / PhonePe / Paytm — ${formatINR(pendingOrder.total)} is already filled in for order ${pendingOrder.ref}.`}
                  </CardDescription>
                </CardHeader>
                <CardContent className="px-4 sm:px-6 pb-4 sm:pb-6">
                  {pendingMethod === "razorpay" ? (
                    <RazorpayPayment
                      orderId={pendingOrder.id}
                      orderRef={pendingOrder.ref}
                      amount={pendingOrder.total}
                      customerName={formData.name}
                      customerEmail={formData.email}
                      customerPhone={formData.phone}
                      onVerified={handleRazorpayVerified}
                      onCancel={handlePaymentCancel}
                    />
                  ) : (
                    <UpiPaymentGateway
                      payeeUpiId={upiId as string}
                      payeeName={payeeName}
                      amount={pendingOrder.total}
                      orderId={pendingOrder.id}
                      orderRef={pendingOrder.ref}
                      onCancel={handlePaymentCancel}
                    />
                  )}
                </CardContent>
              </Card>
            </div>
          ) : (
            <form id="checkout-form" onSubmit={handleSubmit} className="space-y-6 lg:order-1">
              <Card>
                <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-3">
                  <CardTitle className="font-serif font-bold text-[#3A3A3A]">Shipping Information</CardTitle>
                  <CardDescription className="text-[#6B7280]">Enter your delivery details</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 px-4 sm:px-6 pb-4 sm:pb-6">
                  <div className="space-y-2">
                    <Label htmlFor="name" className="font-medium text-[#3A3A3A]">Name</Label>
                    <Input
                      id="name"
                      autoComplete="name"
                      placeholder="Your full name"
                      value={formData.name}
                      onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                      required
                      className={inputClass}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email" className="font-medium text-[#3A3A3A]">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      placeholder="john@example.com"
                      value={formData.email}
                      onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                      required
                      className={inputClass}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone" className="font-medium text-[#3A3A3A]">Phone</Label>
                    <Input
                      id="phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="+91 98765 43210"
                      value={formData.phone}
                      onChange={(e) => setFormData((prev) => ({ ...prev, phone: e.target.value }))}
                      className={inputClass}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="address" className="font-medium text-[#3A3A3A]">Address</Label>
                    <Input
                      id="address"
                      autoComplete="street-address"
                      placeholder="123 Main Street"
                      value={formData.address}
                      onChange={(e) => setFormData((prev) => ({ ...prev, address: e.target.value }))}
                      required
                      className={inputClass}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="city" className="font-medium text-[#3A3A3A]">City</Label>
                      <Input
                        id="city"
                        autoComplete="address-level2"
                        placeholder="Hubballi"
                        value={formData.city}
                        onChange={(e) => setFormData((prev) => ({ ...prev, city: e.target.value }))}
                        required
                        className={inputClass}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="state" className="font-medium text-[#3A3A3A]">State</Label>
                      <Input
                        id="state"
                        autoComplete="address-level1"
                        placeholder="Karnataka"
                        value={formData.state}
                        onChange={(e) => setFormData((prev) => ({ ...prev, state: e.target.value }))}
                        required
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="zipCode" className="font-medium text-[#3A3A3A]">PIN Code</Label>
                    <Input
                      id="zipCode"
                      inputMode="numeric"
                      autoComplete="postal-code"
                      placeholder="580020"
                      value={formData.zipCode}
                      onChange={(e) => setFormData((prev) => ({ ...prev, zipCode: e.target.value }))}
                      required
                      className={inputClass}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Payment method */}
              <Card>
                <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-3">
                  <CardTitle className="font-serif font-bold text-[#3A3A3A]">Payment Method</CardTitle>
                  <CardDescription className="text-[#6B7280]">Choose how you would like to pay</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 px-4 sm:px-6 pb-4 sm:pb-6">
                  <p className="text-sm text-[#6B7280] bg-[#FAF9F5] border border-[#E8DCC4]/60 rounded-xl px-3.5 py-2.5">
                    Your total of <strong className="text-[#3A3A3A]">{formatINR(grandTotal)}</strong> includes{" "}
                    {shippingTotal === 0 ? (
                      <>
                        <strong className="text-[#2D5A4A]">FREE delivery</strong> (orders ₹{FREE_DELIVERY_THRESHOLD}+).
                      </>
                    ) : (
                      <>
                        a <strong className="text-[#3A3A3A]">₹{DELIVERY_CHARGE} delivery charge</strong> (free on orders ₹{FREE_DELIVERY_THRESHOLD}+).
                      </>
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("cash")}
                    className={`w-full flex items-center gap-3 rounded-2xl border-2 px-4 py-3.5 min-h-[56px] text-left transition-colors ${
                      paymentMethod === "cash"
                        ? "border-[#2D5A4A] bg-[#2D5A4A]/5"
                        : "border-[#E8DCC4]/70 bg-white hover:border-[#2D5A4A]/50"
                    }`}
                  >
                    <span className="w-11 h-11 rounded-full bg-[#E8DCC4]/40 flex items-center justify-center shrink-0">
                      <Banknote size={22} strokeWidth={2} className="text-[#2D5A4A]" />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block font-semibold text-[#3A3A3A]">Cash on Delivery</span>
                      <span className="block text-sm text-[#6B7280]">Pay ₹{grandTotal.toFixed(0)} in cash when your order arrives</span>
                    </span>
                    <span className={`w-5 h-5 rounded-full border-2 shrink-0 flex items-center justify-center ${paymentMethod === "cash" ? "border-[#2D5A4A]" : "border-[#D1D5DB]"}`}>
                      {paymentMethod === "cash" && <span className="w-2.5 h-2.5 rounded-full bg-[#2D5A4A]" />}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod("razorpay")}
                    className={`w-full flex items-center gap-3 rounded-2xl border-2 px-4 py-3.5 min-h-[56px] text-left transition-colors ${
                      paymentMethod === "razorpay"
                        ? "border-[#2D5A4A] bg-[#2D5A4A]/5"
                        : "border-[#E8DCC4]/70 bg-white hover:border-[#2D5A4A]/50"
                    }`}
                  >
                    <span className="w-11 h-11 rounded-full bg-[#E8DCC4]/40 flex items-center justify-center shrink-0">
                      <ShieldCheck size={22} strokeWidth={2} className="text-[#2D5A4A]" />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block font-semibold text-[#3A3A3A]">Pay Online — UPI, Card or Netbanking</span>
                      <span className="block text-sm text-[#6B7280]">
                        Pay {formatINR(grandTotal)} now by UPI app, debit/credit card or netbanking — order confirms automatically once payment is verified
                      </span>
                    </span>
                    <span className={`w-5 h-5 rounded-full border-2 shrink-0 flex items-center justify-center ${paymentMethod === "razorpay" ? "border-[#2D5A4A]" : "border-[#D1D5DB]"}`}>
                      {paymentMethod === "razorpay" && <span className="w-2.5 h-2.5 rounded-full bg-[#2D5A4A]" />}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod("upi")}
                    className={`w-full flex items-center gap-3 rounded-2xl border-2 px-4 py-3.5 min-h-[56px] text-left transition-colors ${
                      paymentMethod === "upi"
                        ? "border-[#2D5A4A] bg-[#2D5A4A]/5"
                        : "border-[#E8DCC4]/70 bg-white hover:border-[#2D5A4A]/50"
                    }`}
                  >
                    <span className="w-11 h-11 rounded-full bg-[#E8DCC4]/40 flex items-center justify-center shrink-0">
                      <Smartphone size={22} strokeWidth={2} className="text-[#2D5A4A]" />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block font-semibold text-[#3A3A3A]">UPI Payment (Direct)</span>
                      <span className="block text-sm text-[#6B7280]">
                        Pay {formatINR(grandTotal)} to the store's UPI ID — GPay / PhonePe / Paytm opens with the amount filled in
                      </span>
                    </span>
                    <span className={`w-5 h-5 rounded-full border-2 shrink-0 flex items-center justify-center ${paymentMethod === "upi" ? "border-[#2D5A4A]" : "border-[#D1D5DB]"}`}>
                      {paymentMethod === "upi" && <span className="w-2.5 h-2.5 rounded-full bg-[#2D5A4A]" />}
                    </span>
                  </button>

                  {paymentMethod === "upi" && (
                    <div className="rounded-2xl border border-[#E8DCC4]/70 bg-[#FAF9F5] p-4 space-y-2">
                      {settingsLoaded && !upiReady ? (
                        <p className="text-sm text-[#6B7280] flex items-start gap-2">
                          <AlertCircle size={18} strokeWidth={2} className="text-amber-600 shrink-0 mt-0.5" />
                          <span>
                            UPI payments are being set up by the store. Please choose Cash on
                            Delivery for now.
                          </span>
                        </p>
                      ) : (
                        <>
                          <p className="text-sm font-medium text-[#3A3A3A]">
                            You'll pay <span className="font-bold">{formatINR(grandTotal)}</span> to{" "}
                            <span className="font-bold">{payeeName}</span>
                          </p>
                          <p className="text-xs text-[#6B7280]">
                            After placing your order, your UPI app (GPay / PhonePe / Paytm) will open
                            with {formatINR(grandTotal)} already filled in — just enter your UPI PIN
                            to pay. On a computer you'll get a QR code to scan with your phone. The
                            store verifies your payment and confirms the order — you don't need to
                            tell us anything.
                          </p>
                        </>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Inline submit — tablet & PC */}
              <Button
                type="submit"
                disabled={submitting || (paymentMethod === "upi" && settingsLoaded && !upiReady)}
                className="hidden lg:flex w-full min-h-[52px] py-4 text-lg font-serif bg-[#3A3A3A] hover:bg-[#5A5A5A] text-white disabled:opacity-60 transition-colors"
              >
                {submitting
                  ? paymentMethod === "cash"
                    ? "Placing Order..."
                    : "Creating your order..."
                  : paymentMethod === "cash"
                    ? `Place Order · ₹${grandTotal.toFixed(0)}`
                    : `Continue to Pay · ${formatINR(grandTotal)}`}
              </Button>
            </form>
          )}
        </div>
      </div>

      {/* Sticky place-order bar — phone & tablet (hidden during UPI payment step) */}
      {!pendingOrder && (
        <div className="lg:hidden sticky bottom-0 z-40 bg-white/95 backdrop-blur border-t border-[#E8DCC4]/60 pb-safe">
          <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs text-[#6B7280] leading-tight">Total</p>
              <p className="font-serif font-bold text-lg text-[#3A3A3A] leading-tight">
                ₹{grandTotal.toFixed(0)}
              </p>
            </div>
            <Button
              type="submit"
              form="checkout-form"
              disabled={submitting || (paymentMethod === "upi" && settingsLoaded && !upiReady)}
              className="min-h-[48px] px-6 sm:px-8 font-serif bg-[#3A3A3A] hover:bg-[#5A5A5A] text-white disabled:opacity-60 shrink-0"
            >
              {submitting
                ? "Please wait..."
                : paymentMethod === "cash"
                  ? "Place Order"
                  : "Continue to Pay"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

function useFormState() {
  const [data, setData] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    zipCode: "",
  });
  return [data, setData] as const;
}

export default Checkout;
