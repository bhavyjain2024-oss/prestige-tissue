import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "@/context/CartContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ChevronLeft, ShieldCheck, Truck, CheckCircle2, Banknote, QrCode, Smartphone } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import ProductImage from "@/components/ProductImage";
import { toast } from "sonner";

const Checkout = () => {
  const navigate = useNavigate();
  const { items, total, clearCart } = useCart();
  const [formData, setFormData] = useFormState();
  const [submitting, setSubmitting] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "upi">("cash");
  const [upiQrUrl, setUpiQrUrl] = useState<string | null>(null);
  const [upiId, setUpiId] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from("store_settings")
      .select("upi_qr_url, upi_id")
      .eq("id", 1)
      .single()
      .then(({ data }) => {
        if (data) {
          setUpiQrUrl(data.upi_qr_url);
          setUpiId(data.upi_id);
        }
      });
  }, []);

  const shippingTotal = total >= 499 ? 0 : 49;
  const grandTotal = total + shippingTotal;

  if (items.length === 0) {
    navigate("/cart");
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      // Get current session
      const { data: { session } } = await supabase.auth.getSession();
      const userId = session?.user?.id || null;

      // Create order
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
          status: "confirmed",
          payment_method: paymentMethod,
          payment_status: paymentMethod === "upi" ? "paid" : "pending",
        })
        .select()
        .single();

      if (orderError) throw orderError;

      // Create order items
      const orderItems = items.map((item) => ({
        order_id: order.id,
        product_id: item.id,
        product_name: item.name,
        product_image_url: item.image_url,
        quantity: item.quantity,
        unit_price: item.price,
        total_price: item.price * item.quantity,
      }));

      const { error: itemsError } = await supabase
        .from("order_items")
        .insert(orderItems);

      if (itemsError) throw itemsError;

      clearCart();
      toast.success("Order placed!", {
        description:
          paymentMethod === "upi"
            ? `Thank you, ${formData.name}! Please complete your UPI payment of ₹${grandTotal.toFixed(0)}.`
            : `Thank you for your order, ${formData.name}! Please keep ₹${grandTotal.toFixed(0)} ready for cash on delivery.`,
      });
      navigate("/account");
    } catch (err) {
      console.error("Checkout error:", err);
      toast.error("Checkout failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = "h-12 rounded-xl border-[#E8DCC4]/50 focus:border-[#2D5A4A]";

  return (
    <div className="min-h-screen bg-[#FAF9F5]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-6 sm:mb-8">
          <Button
            variant="ghost"
            size="sm"
            className="text-[#6B7280] hover:text-[#3A3A3A] flex items-center gap-1 min-h-[44px] -ml-2 px-2"
            onClick={() => navigate("/cart")}
          >
            <ChevronLeft size={18} strokeWidth={2} />
            Back to Cart
          </Button>
          <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#3A3A3A]">Checkout</h2>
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
                {items.map((item) => (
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
                  <span>₹{total.toFixed(0)}</span>
                </div>
                <div className="flex justify-between text-sm text-[#6B7280]">
                  <span>Shipping</span>
                  <span>{shippingTotal === 0 ? "Free" : `₹${shippingTotal.toFixed(0)}`}</span>
                </div>
                <div className="h-px bg-[#E8DCC4]/30 my-2" />
                <div className="flex justify-between text-lg font-serif font-bold text-[#3A3A3A]">
                  <span>Total</span>
                  <span>₹{grandTotal.toFixed(0)}</span>
                </div>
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

          {/* Shipping form */}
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
                    <span className="block font-semibold text-[#3A3A3A]">UPI Payment</span>
                    <span className="block text-sm text-[#6B7280]">Pay ₹{grandTotal.toFixed(0)} now via GPay / PhonePe / Paytm</span>
                  </span>
                  <span className={`w-5 h-5 rounded-full border-2 shrink-0 flex items-center justify-center ${paymentMethod === "upi" ? "border-[#2D5A4A]" : "border-[#D1D5DB]"}`}>
                    {paymentMethod === "upi" && <span className="w-2.5 h-2.5 rounded-full bg-[#2D5A4A]" />}
                  </span>
                </button>

                {paymentMethod === "upi" && (
                  <div className="rounded-2xl border border-[#E8DCC4]/70 bg-[#FAF9F5] p-4 text-center space-y-3">
                    {upiQrUrl ? (
                      <>
                        <p className="text-sm font-medium text-[#3A3A3A] flex items-center justify-center gap-2">
                          <QrCode size={18} strokeWidth={2} className="text-[#2D5A4A]" />
                          Scan this QR code to pay ₹{grandTotal.toFixed(0)}
                        </p>
                        <img
                          src={upiQrUrl}
                          alt="UPI payment QR code"
                          className="mx-auto w-52 h-52 sm:w-60 sm:h-60 object-contain rounded-2xl bg-white border border-[#E8DCC4]/60 p-2"
                        />
                        {upiId && (
                          <p className="text-sm text-[#6B7280]">
                            UPI ID: <span className="font-semibold text-[#3A3A3A]">{upiId}</span>
                          </p>
                        )}
                        <p className="text-xs text-[#6B7280] px-2">
                          Pay using any UPI app, then place your order below. Keep the payment screenshot handy.
                        </p>
                      </>
                    ) : (
                      <p className="text-sm text-[#6B7280] py-2 px-2">
                        UPI QR code is being set up by the store. Please choose Cash on Delivery for now, or pay to the store's UPI ID when your order is confirmed.
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Inline submit — tablet & PC */}
            <Button
              type="submit"
              disabled={submitting}
              className="hidden lg:flex w-full min-h-[52px] py-4 text-lg font-serif bg-[#3A3A3A] hover:bg-[#5A5A5A] text-white disabled:opacity-60 transition-colors"
            >
              {submitting ? "Placing Order..." : `Place Order · ₹${grandTotal.toFixed(0)}`}
            </Button>
          </form>
        </div>
      </div>

      {/* Sticky place-order bar — phone & tablet */}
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
            disabled={submitting}
            className="min-h-[48px] px-6 sm:px-8 font-serif bg-[#3A3A3A] hover:bg-[#5A5A5A] text-white disabled:opacity-60 shrink-0"
          >
            {submitting ? "Placing Order..." : "Place Order"}
          </Button>
        </div>
      </div>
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
