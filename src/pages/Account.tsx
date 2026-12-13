import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { User, Package, ChevronRight, LayoutDashboard, Smartphone, X } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import UpiPaymentGateway from "@/components/UpiPaymentGateway";
import RazorpayPayment from "@/components/RazorpayPayment";
import ProductImage from "@/components/ProductImage";
import { formatINR, shortOrderRef } from "@/lib/upi";

type Order = {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  subtotal?: number | null;
  shipping?: number | null;
  total: number;
  status: string;
  payment_method?: string | null;
  payment_status?: string | null;
  created_at: string;
};

type OrderItem = {
  id: string;
  product_name: string;
  product_image_url: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
};

const Account = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [payingOrder, setPayingOrder] = useState<Order | null>(null);
  const [payingOrderItems, setPayingOrderItems] = useState<OrderItem[]>([]);
  const [loadingPayingItems, setLoadingPayingItems] = useState(false);
  const [payingMethod, setPayingMethod] = useState<"razorpay" | "upi">("razorpay");
  const [storeUpiId, setStoreUpiId] = useState<string | null>(null);
  const [storePayeeName, setStorePayeeName] = useState<string>("Prestige Tissues by Laxmi Eco Ware");

  useEffect(() => {
    const loadAccount = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) {
          navigate("/login");
          return;
        }
        setUser(session.user);

        const { data: profileData } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", session.user.id)
          .single();
        setProfile(profileData);

        const { data: ordersData } = await supabase
          .from("orders")
          .select("*")
          .eq("user_id", session.user.id)
          .order("created_at", { ascending: false });
        setOrders(ordersData || []);

        const { data: settingsData } = await supabase
          .from("store_settings")
          .select("upi_id, payee_name")
          .eq("id", 1)
          .single();
        if (settingsData) {
          setStoreUpiId(settingsData.upi_id || null);
          if (settingsData.payee_name) setStorePayeeName(settingsData.payee_name);
        }
      } catch (err) {
        console.error("Error loading account:", err);
      } finally {
        setLoading(false);
      }
    };

    loadAccount();
  }, [navigate]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/login");
  };

  const isUnpaidUpi = (order: Order) =>
    order.payment_method === "upi" && order.payment_status !== "paid" && order.status !== "cancelled";

  const handlePayNow = async (order: Order) => {
    setPayingMethod("razorpay");
    setPayingOrder(order);
    setPayingOrderItems([]);
    setLoadingPayingItems(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
    // Load this order's items so the payment panel shows the full bill
    // (products, subtotal, delivery charge) — not just the total.
    const { data, error } = await supabase
      .from("order_items")
      .select("id, product_name, product_image_url, quantity, unit_price, total_price")
      .eq("order_id", order.id)
      .order("created_at", { ascending: true });
    if (!error && data) setPayingOrderItems(data as OrderItem[]);
    setLoadingPayingItems(false);
  };

  // Razorpay: called only after the server verified the payment signature —
  // the order row is already marked paid/confirmed by the server function.
  const handleRazorpayVerified = () => {
    if (!payingOrder) return;
    setOrders((list) =>
      list.map((o) =>
        o.id === payingOrder.id ? { ...o, payment_status: "paid", status: "confirmed" } : o
      )
    );
    toast.success("Payment successful!", {
      description: `Order ${shortOrderRef(payingOrder.id)} is confirmed. Thank you!`,
    });
    setPayingOrder(null);
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          first_name: (e.target as any).elements.namedItem("firstName")?.value || profile.first_name,
          last_name: (e.target as any).elements.namedItem("lastName")?.value || profile.last_name,
          phone: (e.target as any).elements.namedItem("phone")?.value || profile.phone,
          address: (e.target as any).elements.namedItem("address")?.value || profile.address,
          city: (e.target as any).elements.namedItem("city")?.value || profile.city,
          state: (e.target as any).elements.namedItem("state")?.value || profile.state,
          zip_code: (e.target as any).elements.namedItem("zipCode")?.value || profile.zip_code,
        })
        .eq("id", profile.id);

      if (error) throw error;
      toast.success("Profile updated successfully");
    } catch (err: any) {
      toast.error(err.message || "Failed to update profile");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F5] flex items-center justify-center">
        <div className="animate-pulse h-8 w-32 rounded bg-[#E8DCC4]/30" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#FAF9F5] flex flex-col items-center justify-center py-20 text-center px-4">
        <div className="w-16 h-16 rounded-full bg-[#E8DCC4]/30 flex items-center justify-center mb-4">
          <User size={32} strokeWidth={2} className="text-[#6B7280]" />
        </div>
        <h3 className="text-xl font-serif font-semibold text-[#3A3A3A] mb-4">Please sign in</h3>
        <Button asChild className="min-h-[48px] px-6">
          <Link to="/login">Sign In</Link>
        </Button>
      </div>
    );
  }

  const inputClass = "h-11 rounded-xl border-[#E8DCC4]/50 text-sm";
  const isOwner =
    user?.email?.toLowerCase() === "bhavyjain2024@gmail.com" ||
    profile?.role === "owner";

  return (
    <div className="min-h-screen bg-[#FAF9F5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 sm:mb-8">
          <div className="min-w-0">
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#3A3A3A]">My Account</h2>
            <p className="text-sm sm:text-base text-[#6B7280]">Manage your profile and orders</p>
          </div>
          <Button
            variant="outline"
            onClick={handleSignOut}
            className="text-[#3A3A3A] min-h-[44px] px-4 shrink-0"
          >
            Sign Out
          </Button>
        </div>

        {/* Payment panel — shown when the customer taps "Pay Now" */}
        {payingOrder && (
          <Card className="mb-6 border-[#2D5A4A]/40">
            <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-3 flex flex-row items-start justify-between gap-3 space-y-0">
              <div>
                <CardTitle className="font-serif font-bold text-[#3A3A3A]">
                  Pay {formatINR(Number(payingOrder.total))} for order {shortOrderRef(payingOrder.id)}
                </CardTitle>
                <CardDescription className="text-[#6B7280]">
                  Pay online — your order confirms automatically once the payment is verified.
                </CardDescription>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setPayingOrder(null)}
                className="min-h-[44px] min-w-[44px] text-[#6B7280] hover:text-[#3A3A3A] shrink-0"
                aria-label="Close payment"
              >
                <X size={20} strokeWidth={2} />
              </Button>
            </CardHeader>
            <CardContent className="px-4 sm:px-6 pb-4 sm:pb-6 space-y-5">
              {/* Full bill for this order — items, subtotal, delivery, total */}
              <div className="rounded-2xl border border-[#E8DCC4]/70 bg-[#FAF9F5] p-4 space-y-3">
                <p className="text-sm font-semibold text-[#3A3A3A]">Order Summary</p>
                {loadingPayingItems ? (
                  <p className="text-sm text-[#6B7280]">Loading your items...</p>
                ) : payingOrderItems.length > 0 ? (
                  <div className="space-y-3">
                    {payingOrderItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-3 pb-3 border-b border-[#E8DCC4]/40 last:border-0 last:pb-0"
                      >
                        <ProductImage
                          src={item.product_image_url || ""}
                          alt={item.product_name}
                          className="w-12 shrink-0 rounded-lg"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-[#3A3A3A] leading-snug line-clamp-2">
                            {item.product_name}
                          </p>
                          <p className="text-sm text-[#6B7280]">
                            ₹{Number(item.unit_price).toFixed(0)} × {item.quantity}
                          </p>
                        </div>
                        <span className="font-medium text-[#3A3A3A] shrink-0">
                          ₹{Number(item.total_price).toFixed(0)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-[#6B7280]">Items for this order are not available.</p>
                )}
                <div className="flex justify-between text-sm text-[#6B7280] pt-1">
                  <span>Subtotal</span>
                  <span>
                    ₹{Number(
                      payingOrder.subtotal ??
                        payingOrderItems.reduce((s, i) => s + Number(i.total_price), 0)
                    ).toFixed(0)}
                  </span>
                </div>
                <div className="flex justify-between text-sm text-[#6B7280]">
                  <span>Delivery Charge</span>
                  <span>
                    {Number(payingOrder.shipping ?? 0) === 0 ? (
                      <span className="text-[#2D5A4A] font-semibold">FREE</span>
                    ) : (
                      `₹${Number(payingOrder.shipping).toFixed(0)}`
                    )}
                  </span>
                </div>
                <div className="h-px bg-[#E8DCC4]/50" />
                <div className="flex justify-between text-base font-serif font-bold text-[#3A3A3A]">
                  <span>Total to Pay</span>
                  <span>₹{Number(payingOrder.total).toFixed(0)}</span>
                </div>
              </div>

              {/* Choose how to pay: Razorpay (auto-verified) or direct UPI (owner-verified) */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPayingMethod("razorpay")}
                  aria-pressed={payingMethod === "razorpay"}
                  className={`min-h-[48px] rounded-xl border-2 px-3 py-2 text-sm font-medium transition-colors ${
                    payingMethod === "razorpay"
                      ? "border-[#2D5A4A] bg-[#2D5A4A]/5 text-[#2D5A4A]"
                      : "border-[#E8DCC4]/70 bg-white text-[#3A3A3A] hover:border-[#2D5A4A]/50"
                  }`}
                >
                  Pay Online — UPI / Card / Netbanking
                </button>
                <button
                  type="button"
                  onClick={() => setPayingMethod("upi")}
                  aria-pressed={payingMethod === "upi"}
                  className={`min-h-[48px] rounded-xl border-2 px-3 py-2 text-sm font-medium transition-colors ${
                    payingMethod === "upi"
                      ? "border-[#2D5A4A] bg-[#2D5A4A]/5 text-[#2D5A4A]"
                      : "border-[#E8DCC4]/70 bg-white text-[#3A3A3A] hover:border-[#2D5A4A]/50"
                  }`}
                >
                  UPI (Direct)
                </button>
              </div>

              {payingMethod === "razorpay" ? (
                <RazorpayPayment
                  orderId={payingOrder.id}
                  orderRef={shortOrderRef(payingOrder.id)}
                  amount={Number(payingOrder.total)}
                  customerName={`${user.first_name || ""} ${user.last_name || ""}`.trim() || undefined}
                  customerEmail={user.email}
                  customerPhone={profile?.phone || undefined}
                  onVerified={handleRazorpayVerified}
                  onCancel={() => setPayingOrder(null)}
                />
              ) : storeUpiId ? (
                <UpiPaymentGateway
                  payeeUpiId={storeUpiId}
                  payeeName={storePayeeName}
                  amount={Number(payingOrder.total)}
                  orderId={payingOrder.id}
                  orderRef={shortOrderRef(payingOrder.id)}
                  onCancel={() => setPayingOrder(null)}
                />
              ) : (
                <p className="text-sm text-[#6B7280] bg-[#FAF9F5] border border-[#E8DCC4]/60 rounded-xl px-4 py-3">
                  Direct UPI is being set up by the store. Please use Pay Online above.
                </p>
              )}
            </CardContent>
          </Card>
        )}

        <div className="grid lg:grid-cols-3 gap-6 lg:gap-8 items-start">
          {/* Profile Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            <Card>
              <CardContent className="p-5 sm:p-6 text-center">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#E8DCC4]/30 flex items-center justify-center mx-auto mb-4">
                  <User size={36} strokeWidth={2} className="text-[#2D5A4A]" />
                </div>
                <h3 className="font-serif font-bold text-[#3A3A3A] break-words">
                  {profile?.first_name || ""} {profile?.last_name || ""}
                </h3>
                <p className="text-sm text-[#6B7280] break-all">{user.email}</p>
                {isOwner && (
                  <Button
                    asChild
                    className="mt-4 w-full min-h-[48px] bg-[#2D5A4A] hover:bg-[#234a3d] text-white font-serif"
                  >
                    <Link to="/owner">
                      <LayoutDashboard size={18} strokeWidth={2} className="mr-2" />
                      Owner Dashboard
                    </Link>
                  </Button>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-3">
                <CardTitle className="font-serif font-bold text-[#3A3A3A]">Profile Information</CardTitle>
              </CardHeader>
              <CardContent className="px-4 sm:px-6 pb-4 sm:pb-6">
                <form onSubmit={handleUpdateProfile} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="firstName" className="text-xs font-medium text-[#6B7280] uppercase">First Name</Label>
                      <Input
                        id="firstName"
                        placeholder="First name"
                        defaultValue={profile?.first_name || ""}
                        name="firstName"
                        autoComplete="given-name"
                        className={inputClass}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lastName" className="text-xs font-medium text-[#6B7280] uppercase">Last Name</Label>
                      <Input
                        id="lastName"
                        placeholder="Last name"
                        defaultValue={profile?.last_name || ""}
                        name="lastName"
                        autoComplete="family-name"
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone" className="text-xs font-medium text-[#6B7280] uppercase">Phone</Label>
                    <Input
                      id="phone"
                      type="tel"
                      inputMode="tel"
                      placeholder="Phone"
                      defaultValue={profile?.phone || ""}
                      name="phone"
                      autoComplete="tel"
                      className={inputClass}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="address" className="text-xs font-medium text-[#6B7280] uppercase">Address</Label>
                    <Input
                      id="address"
                      placeholder="Address"
                      defaultValue={profile?.address || ""}
                      name="address"
                      autoComplete="street-address"
                      className={inputClass}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="city" className="text-xs font-medium text-[#6B7280] uppercase">City</Label>
                      <Input
                        id="city"
                        placeholder="City"
                        defaultValue={profile?.city || ""}
                        name="city"
                        autoComplete="address-level2"
                        className={inputClass}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="state" className="text-xs font-medium text-[#6B7280] uppercase">State</Label>
                      <Input
                        id="state"
                        placeholder="State"
                        defaultValue={profile?.state || ""}
                        name="state"
                        autoComplete="address-level1"
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="zipCode" className="text-xs font-medium text-[#6B7280] uppercase">PIN Code</Label>
                    <Input
                      id="zipCode"
                      inputMode="numeric"
                      placeholder="ZIP"
                      defaultValue={profile?.zip_code || ""}
                      name="zipCode"
                      autoComplete="postal-code"
                      className={inputClass}
                    />
                  </div>
                  <Button type="submit" className="w-full min-h-[48px] py-2 text-sm font-serif bg-[#3A3A3A] hover:bg-[#5A5A5A] text-white">
                    Save Changes
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Orders */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-3">
                <CardTitle className="font-serif font-bold text-[#3A3A3A]">Order History</CardTitle>
                <CardDescription className="text-[#6B7280]">Your past and current orders</CardDescription>
              </CardHeader>
              <CardContent className="px-4 sm:px-6 pb-4 sm:pb-6">
                {orders.length === 0 ? (
                  <div className="py-12 text-center px-4">
                    <div className="w-16 h-16 rounded-full bg-[#E8DCC4]/30 flex items-center justify-center mx-auto mb-4">
                      <Package size={32} strokeWidth={2} className="text-[#6B7280]" />
                    </div>
                    <h3 className="font-serif font-semibold text-[#3A3A3A] mb-2">No orders yet</h3>
                    <p className="text-[#6B7280] mb-4">Start shopping to see your orders here.</p>
                    <Button asChild variant="outline" className="min-h-[44px] px-5">
                      <Link to="/products">Start Shopping</Link>
                    </Button>
                  </div>
                ) : (
                  <>
                    {/* Order cards — phone */}
                    <div className="md:hidden space-y-3">
                      {orders.map((order) => (
                        <div key={order.id} className="border border-[#E8DCC4]/50 rounded-2xl bg-white px-4 py-3.5">
                          <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#3A3A3A]">
                                #{order.id.slice(0, 8).toUpperCase()}
                              </p>
                              <p className="text-xs text-[#6B7280]">
                                {new Date(order.created_at).toLocaleDateString("en-IN", {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                })}
                              </p>
                              <span
                                className={`inline-block mt-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium capitalize ${
                                  order.status === "confirmed"
                                    ? "bg-[#E8DCC4]/30 text-[#2D5A4A]"
                                    : "bg-[#F3F4F6] text-[#6B7280]"
                                }`}
                              >
                                {order.status}
                              </span>
                              {isUnpaidUpi(order) && (
                                <span className="inline-block mt-1.5 ml-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-100 text-amber-800">
                                  Payment pending
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <span className="text-sm font-bold text-[#3A3A3A]">
                                ₹{order.total.toFixed(0)}
                              </span>
                              <ChevronRight size={18} strokeWidth={2} className="text-[#6B7280]" />
                            </div>
                          </div>
                          {isUnpaidUpi(order) && (
                            <Button
                              onClick={() => handlePayNow(order)}
                              className="w-full min-h-[48px] mt-3 bg-[#2D5A4A] hover:bg-[#234a3d] text-white font-serif"
                            >
                              <Smartphone size={18} strokeWidth={2} className="mr-2" />
                              Pay {formatINR(Number(order.total))} with UPI
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Order table — tablet & PC */}
                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-[#E8DCC4]/30">
                            <th className="py-4 text-xs font-medium text-[#6B7280] uppercase tracking-wider">Order #</th>
                            <th className="py-4 text-xs font-medium text-[#6B7280] uppercase tracking-wider">Date</th>
                            <th className="py-4 text-xs font-medium text-[#6B7280] uppercase tracking-wider">Total</th>
                            <th className="py-4 text-xs font-medium text-[#6B7280] uppercase tracking-wider">Status</th>
                            <th className="py-4 text-xs font-medium text-[#6B7280] uppercase tracking-wider text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {orders.map((order) => (
                            <tr key={order.id} className="border-b border-[#E8DCC4]/30 hover:bg-[#FAF9F5] transition-colors">
                              <td className="py-4 text-sm text-[#3A3A3A]">
                                #{order.id.slice(0, 8).toUpperCase()}
                              </td>
                              <td className="py-4 text-sm text-[#6B7280]">
                                {new Date(order.created_at).toLocaleDateString()}
                              </td>
                              <td className="py-4 text-sm font-medium text-[#3A3A3A]">
                                ₹{order.total.toFixed(0)}
                              </td>
                              <td className="py-4 text-sm">
                                <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${
                                  order.status === "confirmed"
                                    ? "bg-[#E8DCC4]/30 text-[#2D5A4A]"
                                    : "bg-[#F3F4F6] text-[#6B7280]"
                                }`}>
                                  {order.status}
                                </span>
                                {isUnpaidUpi(order) && (
                                  <span className="ml-2 px-2 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                                    Payment pending
                                  </span>
                                )}
                              </td>
                              <td className="py-4 text-sm text-right">
                                {isUnpaidUpi(order) ? (
                                  <Button
                                    size="sm"
                                    onClick={() => handlePayNow(order)}
                                    className="min-h-[40px] px-4 bg-[#2D5A4A] hover:bg-[#234a3d] text-white font-serif"
                                  >
                                    <Smartphone size={16} strokeWidth={2} className="mr-1.5" />
                                    Pay Now
                                  </Button>
                                ) : (
                                  <Button variant="ghost" size="icon" className="h-10 w-10 text-[#3A3A3A] hover:bg-[#E8DCC4]/30" aria-label="View order">
                                    <ChevronRight size={16} strokeWidth={2} />
                                  </Button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Account;
