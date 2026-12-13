import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "@/context/CartContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CreditCard, Mail, Phone, Home, ShieldCheck, Truck, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const Checkout = () => {
  const navigate = useNavigate();
  const { items, total, clearCart } = useCart();
  const [formData, setFormData] = useFormState();
  const [submitting, setSubmitting] = useState(false);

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
          first_name: formData.firstName,
          last_name: formData.lastName,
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
          payment_status: "paid",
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
        description: `Thank you for your order, ${formData.firstName}!`,
      });
      navigate("/account");
    } catch (err) {
      console.error("Checkout error:", err);
      toast.error("Checkout failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F5]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <Button
            variant="ghost"
            size="sm"
            className="text-[#6B7280] hover:text-[#3A3A3A] flex items-center gap-2"
            onClick={() => navigate("/cart")}
          >
            ← Back to Cart
          </Button>
          <h2 className="text-2xl font-serif font-bold text-[#3A3A3A]">Checkout</h2>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="font-serif font-bold text-[#3A3A3A]">Shipping Information</CardTitle>
                <CardDescription className="text-[#6B7280]">Enter your delivery details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="font-medium text-[#3A3A3A]">First Name</Label>
                    <Input
                      placeholder="John"
                      value={formData.firstName}
                      onChange={(e) => setFormData((prev) => ({ ...prev, firstName: e.target.value }))}
                      required
                      className="rounded-xl border-[#E8DCC4]/50 focus:border-[#2D5A4A]"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-medium text-[#3A3A3A]">Last Name</Label>
                    <Input
                      placeholder="Doe"
                      value={formData.lastName}
                      onChange={(e) => setFormData((prev) => ({ ...prev, lastName: e.target.value }))}
                      required
                      className="rounded-xl border-[#E8DCC4]/50 focus:border-[#2D5A4A]"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="font-medium text-[#3A3A3A]">Email</Label>
                  <Input
                    type="email"
                    placeholder="john@example.com"
                    value={formData.email}
                    onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                    required
                    className="rounded-xl border-[#E8DCC4]/50 focus:border-[#2D5A4A]"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="font-medium text-[#3A3A3A]">Phone</Label>
                  <Input
                    placeholder="+1 (555) 000-0000"
                    value={formData.phone}
                    onChange={(e) => setFormData((prev) => ({ ...prev, phone: e.target.value }))}
                    className="rounded-xl border-[#E8DCC4]/50 focus:border-[#2D5A4A]"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="font-medium text-[#3A3A3A]">Address</Label>
                  <Input
                    placeholder="123 Main Street"
                    value={formData.address}
                    onChange={(e) => setFormData((prev) => ({ ...prev, address: e.target.value }))}
                    required
                    className="rounded-xl border-[#E8DCC4]/50 focus:border-[#2D5A4A]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="font-medium text-[#3A3A3A]">City</Label>
                    <Input
                      placeholder="New York"
                      value={formData.city}
                      onChange={(e) => setFormData((prev) => ({ ...prev, city: e.target.value }))}
                      required
                      className="rounded-xl border-[#E8DCC4]/50 focus:border-[#2D5A4A]"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-medium text-[#3A3A3A]">State</Label>
                    <Input
                      placeholder="NY"
                      value={formData.state}
                      onChange={(e) => setFormData((prev) => ({ ...prev, state: e.target.value }))}
                      required
                      className="rounded-xl border-[#E8DCC4]/50 focus:border-[#2D5A4A]"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="font-medium text-[#3A3A3A]">ZIP Code</Label>
                  <Input
                    placeholder="10001"
                    value={formData.zipCode}
                    onChange={(e) => setFormData((prev) => ({ ...prev, zipCode: e.target.value }))}
                    required
                    className="rounded-xl border-[#E8DCC4]/50 focus:border-[#2D5A4A]"
                  />
                </div>
              </CardContent>
            </Card>
          </form>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="font-serif font-bold text-[#3A3A3A]">Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {items.map((item) => (
                  <div key={item.id} className="flex items-center gap-4 pb-4 border-b border-[#E8DCC4]/30 last:border-0 last:pb-0">
                    <div className="w-16 h-16 rounded-lg bg-[#F7F3EA] flex items-center justify-center overflow-hidden">
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="w-full object-cover object-top"
                        style={{ height: "62%" }}
                      />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-medium text-[#3A3A3A]">{item.name}</h4>
                      <p className="text-sm text-[#6B7280]">₹{item.price.toFixed(0)} × {item.quantity}</p>
                    </div>
                    <span className="font-medium text-[#3A3A3A]">₹{(item.price * item.quantity).toFixed(0)}</span>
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

            <div className="space-y-3">
              {[
                { icon: <ShieldCheck size={20} strokeWidth={2} className="text-[#2D5A4A]" />, text: "Secure SSL encryption" },
                { icon: <Truck size={20} strokeWidth={2} className="text-[#2D5A4A]" />, text: "Fast & reliable delivery" },
                { icon: <CheckCircle2 size={20} strokeWidth={2} className="text-[#2D5A4A]" />, text: "Order confirmation email" },
              ].map((item, idx) => (
                <div key={idx} className="flex items-center gap-3 p-3 rounded-xl bg-white border border-[#E8DCC4]/50">
                  {item.icon}
                  <span className="text-sm text-[#6B7280]">{item.text}</span>
                </div>
              ))}
            </div>

            <Button
              type="submit"
              form="checkout-form"
              disabled={submitting}
              className="w-full py-4 text-lg font-serif bg-[#3A3A3A] hover:bg-[#5A5A5A] text-white disabled:opacity-60 transition-colors"
            >
              {submitting ? "Placing Order..." : "Place Order"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

function useFormState() {
  const [data, setData] = React.useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    zipCode: "",
  });
  return [data, setData] as const;
}

import React from "react";

export default Checkout;
